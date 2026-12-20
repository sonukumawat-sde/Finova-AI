import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, LogOut, Trash2, Copy, Check, Sun, Moon } from 'lucide-react';
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import AuthService, { WhatsAppConfig } from '@/services/auth';
import { clearAuth, getErrorMessage } from '@/services/api';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input } from '@/components/ui';

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currency, setCurrency] = useState<'INR' | 'USD' | 'EUR' | 'GBP' | 'AED'>(user?.currency || 'INR');
  const [emailNotif, setEmailNotif] = useState(user?.notificationPreferences?.email ?? true);
  const [whatsappNotif, setWhatsappNotif] = useState(user?.notificationPreferences?.whatsapp ?? true);
  const [waConfig, setWaConfig] = useState<WhatsAppConfig | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpPending, setOtpPending] = useState(false);
  const [otpSentInfo, setOtpSentInfo] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  useEffect(() => {
    AuthService.getProfile()
      .then((profile) => {
        setUser(profile);
        setName(profile.name || '');
        setPhone(profile.phone || '');
        setCurrency(profile.currency || 'INR');
        setEmailNotif(profile.notificationPreferences?.email ?? true);
        setWhatsappNotif(profile.notificationPreferences?.whatsapp ?? true);
        setProfileError(null);
      })
      .catch((err) => setProfileError(getErrorMessage(err, 'Failed to refresh profile details')));

    AuthService.getWhatsAppConfig()
      .then(setWaConfig)
      .catch(() => setWaConfig(null));
  }, [setUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await AuthService.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        currency,
        theme,
      });
      setUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePreference = async (key: 'email' | 'whatsapp', value: boolean) => {
    if (key === 'email') setEmailNotif(value);
    else setWhatsappNotif(value);
    setSavingPrefs(true);
    try {
      const prefs = await AuthService.updatePreferences({ [key]: value });
      if (user) setUser({ ...user, notificationPreferences: prefs });
      toast.success('Preferences saved');
    } catch (err) {
      if (key === 'email') setEmailNotif(!value);
      else setWhatsappNotif(!value);
      toast.error(getErrorMessage(err, 'Failed to update preferences'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    setSavingPassword(true);
    try {
      await AuthService.updatePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      clearAuth();
      setUser(null);
      queryClient.clear();
      toast.success('Password updated. Please log in again.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCopyWebhook = async () => {
    if (!waConfig?.webhookUrl) return;
    try {
      await navigator.clipboard.writeText(waConfig.webhookUrl);
      setCopiedWebhook(true);
      toast.success('Webhook URL copied');
      setTimeout(() => setCopiedWebhook(false), 1800);
    } catch {
      toast.error('Clipboard unavailable — please copy the URL manually');
    }
  };

  const handleRequestWhatsAppOtp = async () => {
    if (!phone.trim()) {
      toast.error('Enter your WhatsApp phone number first');
      return;
    }
    setSendingOtp(true);
    setOtpSentInfo(null);
    try {
      const result = await AuthService.linkWhatsApp(phone.trim());
      setWaConfig((prev) => (prev ? { ...prev, phone: result.phone, phoneVerified: result.phoneVerified } : prev));
      if (user) {
        const nextUser = { ...user, phone: result.phone, phoneVerified: result.phoneVerified };
        setUser(nextUser);
        localStorage.setItem('user', JSON.stringify(nextUser));
      }
      if (result.devOtp) {
        setOtpPending(true);
        setOtpSentInfo(`Dev mode OTP (Twilio offline): ${result.devOtp}`);
        toast.success('Dev OTP generated');
      } else if (result.otpSent) {
        setOtpPending(true);
        setOtpSentInfo('Verification code sent to your WhatsApp.');
        toast.success('OTP sent to WhatsApp');
      } else {
        setOtpPending(false);
        setOtpSentInfo('Could not deliver OTP right now. Check Twilio configuration and retry.');
        toast.error('OTP could not be delivered');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send verification code'));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyWhatsAppOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpInput.trim())) {
      toast.error('Enter the 6-digit verification code');
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await AuthService.verifyWhatsAppOTP(otpInput.trim());
      setOtpPending(false);
      setOtpInput('');
      setOtpSentInfo(null);
      setWaConfig((prev) => (prev ? { ...prev, phone: res.phone, phoneVerified: true, whatsappEnabled: true } : prev));
      setWhatsappNotif(true);
      if (user) {
        const nextUser = { ...user, phone: res.phone, phoneVerified: true, notificationPreferences: res.notificationPreferences };
        setUser(nextUser);
        localStorage.setItem('user', JSON.stringify(nextUser));
      }
      toast.success('WhatsApp number verified!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid verification code'));
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await AuthService.deleteAccount();
      setUser(null);
      toast.success('Account deleted');
      navigate('/register', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete account'));
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppLayout
      breadcrumb="Settings"
      title="Settings"
      subtitle="Manage profile details, appearance, WhatsApp integration, and security."
    >
      <div className="max-w-3xl space-y-5">
        {profileError && (
          <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            {profileError}
          </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Profile &amp; Currency</CardTitle>
            <CardDescription>Changes save directly to your account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-xs font-medium text-muted-foreground">Full Name</label>
                  <Input id="name" className="rounded-xl h-10" value={name} onChange={(e) => setName(e.target.value)} minLength={2} required />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-xs font-medium text-muted-foreground">Email</label>
                  <Input id="email" className="rounded-xl h-10" value={user?.email || ''} readOnly disabled />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="phone" className="text-xs font-medium text-muted-foreground">WhatsApp Phone</label>
                  <Input id="phone" type="tel" className="rounded-xl h-10" placeholder="+919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="currency" className="text-xs font-medium text-muted-foreground">Default Currency</label>
                  <select id="currency" name="currency" value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30">
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="AED">AED</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="text-xs font-medium text-muted-foreground">Appearance</label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setTheme('light')} className={cn('rounded-xl border p-3.5 text-left flex items-center gap-3 transition-all', theme === 'light' ? 'border-[#0B70E0] bg-[#F0F7FF] text-[#111827]' : 'border-border bg-card hover:bg-secondary')}>
                    <Sun className="h-4 w-4 text-[#0B70E0]" />
                    <div>
                      <p className="text-sm font-semibold">Light</p>
                      <p className="text-xs text-muted-foreground">Clean white canvas</p>
                    </div>
                  </button>
                  <button type="button" onClick={() => setTheme('dark')} className={cn('rounded-xl border p-3.5 text-left flex items-center gap-3 transition-all', theme === 'dark' ? 'border-[#0B70E0] bg-[#0B70E0]/15 text-white' : 'border-border bg-card hover:bg-secondary')}>
                    <Moon className="h-4 w-4 text-[#0B70E0]" />
                    <div>
                      <p className="text-sm font-semibold">Dark</p>
                      <p className="text-xs text-muted-foreground">Low-light slate mode</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingProfile} className="px-6">
                  {savingProfile ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                  Save Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications &amp; WhatsApp Bot</CardTitle>
            <CardDescription>{waConfig?.configured ? 'Twilio webhook configured on backend.' : 'Optional Twilio credentials not configured.'}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {waConfig?.webhookUrl && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-[#F9FAFB] dark:bg-secondary/50 px-3.5 py-2.5">
                <code className="text-xs font-mono truncate flex-1 text-muted-foreground">{waConfig.webhookUrl}</code>
                <Button type="button" variant="outline" size="sm" onClick={handleCopyWebhook} className="h-7 gap-1 text-xs shrink-0">
                  {copiedWebhook ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedWebhook ? 'Copied' : 'Copy'}
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-border bg-[#F9FAFB] dark:bg-secondary/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">WhatsApp Number Verification</p>
                  <p className="text-xs text-muted-foreground">
                    {waConfig?.phoneVerified
                      ? `Verified: ${waConfig.phone}`
                      : 'Verify your number via 6-digit OTP to activate WhatsApp logging.'}
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={handleRequestWhatsAppOtp} disabled={sendingOtp}>
                  {sendingOtp ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                  {waConfig?.phoneVerified ? 'Re-verify' : 'Send OTP'}
                </Button>
              </div>
              {otpSentInfo && <p className="text-xs text-[#0B70E0] font-medium">{otpSentInfo}</p>}
              {otpPending && (
                <form onSubmit={handleVerifyWhatsAppOtp} className="flex items-center gap-2">
                  <Input
                    id="whatsapp-otp"
                    name="otp"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    className="h-9 max-w-[180px] rounded-xl font-mono"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                  />
                  <Button type="submit" size="sm" disabled={verifyingOtp}>
                    {verifyingOtp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Verify'}
                  </Button>
                </form>
              )}
            </div>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium">WhatsApp Expense Tracking</p>
                <p className="text-xs text-muted-foreground">Log expenses directly by messaging the bot</p>
              </div>
              <input type="checkbox" checked={whatsappNotif} disabled={savingPrefs} onChange={(e) => handleTogglePreference('whatsapp', e.target.checked)} className="h-4 w-4 accent-[#0B70E0]" />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-border">
              <div>
                <p className="text-sm font-medium">Email Notifications</p>
                <p className="text-xs text-muted-foreground">Receive monthly spending summaries</p>
              </div>
              <input type="checkbox" checked={emailNotif} disabled={savingPrefs} onChange={(e) => handleTogglePreference('email', e.target.checked)} className="h-4 w-4 accent-[#0B70E0]" />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="currentPassword" className="text-xs font-medium text-muted-foreground">Current Password</label>
                  <Input id="currentPassword" type="password" className="rounded-xl h-10" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="newPassword" className="text-xs font-medium text-muted-foreground">New Password</label>
                  <Input id="newPassword" type="password" minLength={8} className="rounded-xl h-10" placeholder="Min 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                </div>
              </div>
              <Button type="submit" variant="outline" disabled={savingPassword}>
                {savingPassword ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-destructive/25">
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" onClick={handleLogout} className="gap-1.5">
              <LogOut className="h-3.5 w-3.5" /> Log Out
            </Button>
            <Button variant="destructive" onClick={() => setConfirmDeleteOpen(true)} disabled={deleting} className="gap-1.5">
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              Delete Account
            </Button>
          </CardContent>
        </Card>
      </div>
      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Account Permanently"
        description="This deletes your account, all expenses, all budgets, and active sessions. This action cannot be undone."
        confirmLabel="Delete Forever"
        destructive
        loading={deleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
      />
    </AppLayout>
  );
}
