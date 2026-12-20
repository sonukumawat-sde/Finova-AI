#!/usr/bin/env python3
"""
Generate a reproducible, domain-clean synthetic training dataset (English + Indian-English + Hinglish)
with category-specific merchants and zero cross-category template overlaps.
"""

import random
from pathlib import Path
import pandas as pd

SEED = 42
SCRIPT_DIR = Path(__file__).resolve().parent
OUTPUT_PATH = SCRIPT_DIR / "training_data.csv"

CATEGORY_SPECS = {
    "food": {
        "places": [
            "Swiggy", "Zomato", "Starbucks", "McDonald's", "Domino's", "KFC",
            "Burger King", "Subway", "Haldiram's", "Bikanervala", "local cafe",
            "college canteen", "bakery", "street food stall", "restaurant",
        ],
        "templates": [
            "lunch at {place}", "dinner at {place}", "breakfast at {place}",
            "coffee at {place}", "chai at {place}", "snacks from {place}",
            "food delivery from {place}", "ordered pizza from {place}",
            "burger meal at {place}", "biryani from {place}", "momos at {place}",
            "aaj {place} pe khana khaya", "chai aur samosa at {place}",
            "nashta kiya {place} me", "paneer roll from {place}",
            "dinner order {place}", "ice cream at {place}", "tea break at {place}",
        ],
    },
    "groceries": {
        "places": [
            "Blinkit", "Zepto", "BigBasket", "DMart", "Reliance Fresh",
            "More Supermarket", "Nature's Basket", "kirana store", "sabzi mandi",
            "dairy booth", "Whole Foods", "Walmart", "local market",
        ],
        "templates": [
            "groceries from {place}", "weekly grocery run at {place}",
            "ordered vegetables from {place}", "fresh fruits from {place}",
            "milk and bread from {place}", "household staples at {place}",
            "pantry restock from {place}", "sabzi aur doodh from {place}",
            "kirana shopping at {place}", "rashan liya {place} se",
            "eggs and rice from {place}", "cooking oil from {place}",
            "monthly groceries {place}", "supermarket essentials {place}",
        ],
    },
    "transport": {
        "places": [
            "Uber", "Ola", "Rapido", "Metro", "BMTC", "DTC",
            "HP petrol pump", "Indian Oil", "Bharat Petroleum", "Shell",
            "office parking", "city toll plaza", "auto stand",
        ],
        "templates": [
            "uber ride to office", "ola cab to station", "rapido bike ride",
            "auto rickshaw fare", "metro card recharge", "city bus fare",
            "petrol fill at {place}", "diesel refill at {place}",
            "parking fee at {place}", "fastag toll at {place}",
            "cab ride from {place}", "office commute by {place}",
            "auto diya station ke liye", "car wash and servicing",
            "two wheeler fuel at {place}", "taxi ride downtown",
        ],
    },
    "shopping": {
        "places": [
            "Amazon", "Flipkart", "Myntra", "Ajio", "Meesho", "Nykaa",
            "Zara", "H&M", "Croma", "Reliance Digital", "Apple Store",
            "Decathlon", "Westside", "mall",
        ],
        "templates": [
            "online order from {place}", "bought clothes at {place}",
            "new shoes from {place}", "electronics purchase at {place}",
            "headphones from {place}", "home decor from {place}",
            "gift shopping at {place}", "kapde kharide {place} se",
            "joota aur shirt from {place}", "backpack order on {place}",
            "skincare order on {place}", "gadgets bought at {place}",
            "furniture item from {place}", "watch purchased at {place}",
        ],
    },
    "entertainment": {
        "places": [
            "Netflix", "Spotify", "Disney+ Hotstar", "Amazon Prime",
            "YouTube Premium", "PVR Cinemas", "INOX", "BookMyShow",
            "PlayStation Store", "Steam", "concert arena", "bowling alley",
        ],
        "templates": [
            "{place} monthly subscription", "movie tickets at {place}",
            "cinema show booked on {place}", "weekend movie at {place}",
            "concert tickets via {place}", "gaming purchase on {place}",
            "music streaming {place}", "comedy show ticket {place}",
            "bowling night at {place}", "arcade games at {place}",
            "match ticket booked on {place}", "ott renewal {place}",
        ],
    },
    "health": {
        "places": [
            "Apollo Pharmacy", "1mg", "PharmEasy", "MedPlus", "Cult.fit",
            "Max Hospital", "Fortis Clinic", "dental clinic", "eye hospital",
            "diagnostic lab", "local chemist", "physiotherapy center",
        ],
        "templates": [
            "medicines from {place}", "doctor consultation at {place}",
            "health checkup at {place}", "blood test at {place}",
            "dental cleaning at {place}", "eye checkup at {place}",
            "pharmacy purchase at {place}", "vitamins from {place}",
            "dawai li {place} se", "gym membership at {place}",
            "hospital visit {place}", "clinic fee at {place}",
            "protein supplement from {place}", "medical prescription {place}",
        ],
    },
    "education": {
        "places": [
            "Coursera", "Udemy", "edX", "Unacademy", "PhysicsWallah",
            "Scaler", "university portal", "college library", "coaching center",
            "Pearson store", "certification board", "language institute",
        ],
        "templates": [
            "online course on {place}", "certification fee at {place}",
            "tuition fee at {place}", "semester fee {place}",
            "exam registration on {place}", "textbooks from {place}",
            "workshop fee at {place}", "study material from {place}",
            "coding bootcamp {place}", "coaching classes at {place}",
            "kitab kharidi {place} se", "reference books for exam",
            "degree application fee {place}", "skill training on {place}",
        ],
    },
    "rent": {
        "places": [
            "landlord", "2bhk flat", "pg accommodation", "studio apartment",
            "hostel room", "shared flat", "society apartment", "NoBroker",
        ],
        "templates": [
            "monthly house rent to {place}", "flat rent paid to {place}",
            "room rent for {place}", "pg monthly rent {place}",
            "apartment lease payment {place}", "security deposit for {place}",
            "hostel room rent {place}", "kamre ka kiraya {place}",
            "ghar ka kiraya diya", "maintenance and rent for {place}",
        ],
    },
    "bills": {
        "places": [
            "Jio", "Airtel", "Vi", "BSNL", "ACT Fibernet",
            "JioFiber", "Airtel Broadband", "HDFC Credit Card", "ICICI Card",
            "Tata Play", "insurance portal",
        ],
        "templates": [
            "{place} mobile recharge", "{place} postpaid phone bill",
            "{place} wifi broadband bill", "{place} internet renewal",
            "credit card bill payment {place}", "dth recharge on {place}",
            "prepaid data pack {place}", "phone recharge {place}",
            "broadband monthly invoice {place}", "cable tv recharge {place}",
            "annual insurance premium {place}", "loan emi payment {place}",
        ],
    },
    "utilities": {
        "places": [
            "BESCOM", "TATA Power", "Adani Electricity", "BSES",
            "Indane Gas", "HP Gas", "Mahanagar Gas", "water board",
            "municipal corporation", "society maintenance",
        ],
        "templates": [
            "electricity bill {place}", "power supply bill {place}",
            "bijli ka bill {place}", "water supply bill {place}",
            "paani ka bill {place}", "lpg gas cylinder from {place}",
            "piped gas utility {place}", "cooking gas booking {place}",
            "garbage collection fee {place}", "municipal water tax {place}",
            "sewage utility charge {place}", "power backup charges {place}",
        ],
    },
    "travel": {
        "places": [
            "IndiGo", "Air India", "Vistara", "IRCTC", "MakeMyTrip",
            "Goibibo", "Airbnb", "OYO", "Booking.com", "Taj Hotel",
            "Goa", "Manali", "Jaipur", "Mumbai", "Delhi", "Bangalore",
        ],
        "templates": [
            "flight booking via {place}", "round trip flight to {place}",
            "train ticket booked on {place}", "hotel stay booked on {place}",
            "resort booking in {place}", "weekend trip to {place}",
            "vacation package via {place}", "airbnb stay in {place}",
            "travel insurance via {place}", "luggage bag for {place} trip",
            "visa processing fee", "airport shuttle for {place} trip",
        ],
    },
    "other": {
        "places": [
            "bank", "charity trust", "temple", "courier service",
            "laundry shop", "salon", "repair shop", "atm",
        ],
        "templates": [
            "miscellaneous charge at {place}", "donation to {place}",
            "bank processing fee at {place}", "atm withdrawal fee",
            "late payment penalty {place}", "courier postage at {place}",
            "dry cleaning at {place}", "haircut at {place}",
            "tip left at {place}", "random expense at {place}",
            "service charge {place}", "gift envelope donation",
        ],
    },
}


def generate_samples(per_category: int = 450):
    rng = random.Random(SEED)
    rows = []
    time_suffixes = ["", "", "", " today", " yesterday", " aaj", " kal", " last week"]
    prefixes = ["", "", "paid for ", "spent on "]

    for category, spec in CATEGORY_SPECS.items():
        places = spec["places"]
        templates = spec["templates"]
        seen = set()
        attempts = 0
        while len(seen) < per_category and attempts < per_category * 15:
            attempts += 1
            tpl = rng.choice(templates)
            place = rng.choice(places)
            base = tpl.format(place=place) if "{place}" in tpl else tpl
            prefix = rng.choice(prefixes)
            suffix = rng.choice(time_suffixes)
            desc = f"{prefix}{base}{suffix}".strip().lower()
            if rng.random() < 0.25:
                amt = rng.choice([20, 50, 120, 250, 499, 650, 1200, 2500, 4800])
                unit = rng.choice(["rs", "inr", "₹"])
                desc = f"{desc} {unit} {amt}"
            if desc in seen:
                continue
            seen.add(desc)
            rows.append((desc, category))

    rng.shuffle(rows)
    return rows


def main():
    rows = generate_samples(per_category=450)
    df = pd.DataFrame(rows, columns=["description", "category"])
    df.to_csv(OUTPUT_PATH, index=False)
    print(f"Saved {len(df)} unique samples to {OUTPUT_PATH}")
    print(df["category"].value_counts().to_string())


if __name__ == "__main__":
    main()
