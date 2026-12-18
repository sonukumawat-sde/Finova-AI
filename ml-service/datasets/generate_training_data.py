#!/usr/bin/env python3
"""
Generate synthetic training data for expense category classification.
Creates a CSV with expense descriptions and their categories.
"""

import pandas as pd
import random
from typing import List, Tuple

# Category templates with example descriptions
CATEGORY_TEMPLATES = {
    "food": [
        "lunch at {place}", "dinner at {place}", "breakfast at {place}",
        "coffee at {place}", "food delivery from {place}", "groceries from {place}",
        "snacks from {place}", "meal at {place}", "restaurant {place}",
        "takeout from {place}", "eating out at {place}", "food court {place}",
        "pizza from {place}", "burger at {place}", "sandwich from {place}",
        "coffee and pastry at {place}", "brunch at {place}", "street food {place}"
    ],
    "groceries": [
        "groceries at {place}", "supermarket {place}", "weekly shop at {place}",
        "food shopping at {place}", "grocery run at {place}", "essentials from {place}",
        "household items from {place}", "provisions from {place}", "market {place}",
        "wholesale club {place}", "bulk buying at {place}", "pantry restock at {place}"
    ],
    "transport": [
        "uber to {place}", "lyft to {place}", "taxi to {place}", "bus fare",
        "metro ticket", "subway fare", "train ticket to {place}", "fuel at {place}",
        "gas station {place}", "petrol at {place}", "parking at {place}",
        "toll fee", "flight to {place}", "bus pass", "monthly transit pass",
        "car maintenance at {place}", "oil change at {place}", "car wash at {place}"
    ],
    "shopping": [
        "shopping at {place}", "bought clothes at {place}", "electronics from {place}",
        "online order from {place}", "amazon order", "clothing from {place}",
        "shoes from {place}", "accessories from {place}", "gadgets from {place}",
        "home decor from {place}", "furniture from {place}", "appliances from {place}",
        "books from {place}", "gifts from {place}", "mall shopping at {place}"
    ],
    "entertainment": [
        "movie at {place}", "cinema tickets", "netflix subscription", "spotify premium",
        "concert tickets for {place}", "theater tickets", "gaming at {place}",
        "bowling at {place}", "arcade at {place}", "amusement park {place}",
        "streaming service", "video games", "board games at {place}",
        "comedy show at {place}", "live music at {place}", "event tickets"
    ],
    "health": [
        "pharmacy at {place}", "doctor visit at {place}", "hospital {place}",
        "dental checkup at {place}", "medicines from {place}", "health checkup at {place}",
        "physiotherapy at {place}", "eye checkup at {place}", "vitamins from {place}",
        "supplements from {place}", "medical test at {place}", "clinic visit at {place}",
        "therapy session at {place}", "wellness at {place}", "gym membership at {place}"
    ],
    "education": [
        "course at {place}", "online course from {place}", "tuition at {place}",
        "books for {place}", "certification at {place}", "workshop at {place}",
        "training at {place}", "skillshare subscription", "coursera course",
        "udemy course", "language learning at {place}", "tutoring at {place}",
        "exam fees at {place}", "study materials from {place}", "degree at {place}"
    ],
    "rent": [
        "rent for {place}", "apartment rent", "house rent", "room rent at {place}",
        "monthly rent", "lease payment at {place}", "housing rent at {place}",
        "pg rent at {place}", "hostel fees at {place}", "accommodation at {place}"
    ],
    "bills": [
        "electricity bill", "water bill", "internet bill", "phone bill",
        "mobile recharge", "broadband bill", "gas bill", "cable bill",
        "subscription bill for {place}", "utility bill", "monthly bills",
        "electricity payment", "water payment", "internet payment"
    ],
    "utilities": [
        "water bill", "electricity bill", "gas bill", "internet bill",
        "phone bill", "trash collection", "sewage bill", "heating bill",
        "cooling bill", "utility payment", "municipal charges"
    ],
    "travel": [
        "flight to {place}", "hotel at {place}", "airbnb at {place}",
        "travel to {place}", "vacation at {place}", "trip to {place}",
        "booking at {place}", "resort at {place}", "hostel at {place}",
        "travel insurance", "visa fees for {place}", "passport renewal",
        "luggage at {place}", "tour at {place}", "excursion at {place}"
    ],
    "other": [
        "miscellaneous at {place}", "random purchase at {place}", "other expense at {place}",
        "donation to {place}", "charity at {place}", "tip at {place}",
        "service fee at {place}", "processing fee", "bank charges",
        "atm fee", "late fee", "penalty at {place}", "fine at {place}"
    ]
}

# Place names for variety
PLACES = [
    "McDonald's", "Starbucks", "Subway", "Domino's", "KFC", "Burger King",
    "Pizza Hut", "Taco Bell", "Chipotle", "Panera Bread", "Whole Foods",
    "Walmart", "Target", "Costco", "Trader Joe's", "Safeway", "Kroger",
    "Amazon", "Best Buy", "Apple Store", "Nike", "Adidas", "Zara",
    "H&M", "Uniqlo", "Gap", "Old Navy", "Macy's", "Nordstrom",
    "Uber", "Lyft", "Shell", "BP", "Exxon", "Chevron",
    "Netflix", "Spotify", "Disney+", "Hulu", "AMC Theaters", "Regal Cinemas",
    "CVS", "Walgreens", "Rite Aid", "Kaiser", "Mayo Clinic", "Cleveland Clinic",
    "Coursera", "Udemy", "edX", "Skillshare", "MasterClass", "Duolingo",
    "Airbnb", "Booking.com", "Expedia", "Marriott", "Hilton", "Hyatt",
    "Delta", "United", "American Airlines", "Southwest", "JetBlue",
    "Local Cafe", "Corner Store", "Downtown Mall", "City Center", "Main Street"
]

def generate_samples(count: int = 5000) -> List[Tuple[str, str]]:
    """Generate synthetic expense descriptions with categories."""
    samples = []

    # Ensure balanced distribution
    categories = list(CATEGORY_TEMPLATES.keys())
    samples_per_category = count // len(categories)

    for category in categories:
        templates = CATEGORY_TEMPLATES[category]
        for _ in range(samples_per_category):
            template = random.choice(templates)
            place = random.choice(PLACES)

            # Add some variations
            variations = [
                template.format(place=place),
                f"paid for {template.format(place=place)}",
                f"spent on {template.format(place=place)}",
                f"{template.format(place=place)} payment",
            ]

            desc = random.choice(variations)

            # Add amount sometimes
            if random.random() < 0.3:
                amount = random.randint(5, 500)
                desc = f"{desc} ${amount}"

            # Add date context sometimes
            if random.random() < 0.2:
                time_context = random.choice(["yesterday", "today", "last week", "this morning", "last night"])
                desc = f"{desc} {time_context}"

            samples.append((desc.lower(), category))

    # Shuffle
    random.shuffle(samples)
    return samples

def main():
    print("Generating training data...")
    samples = generate_samples(10000)

    df = pd.DataFrame(samples, columns=["description", "category"])
    df.to_csv("datasets/training_data.csv", index=False)

    print(f"Generated {len(samples)} samples")
    print(f"Category distribution:")
    print(df['category'].value_counts())
    print("\nSample data:")
    print(df.head(20))

if __name__ == "__main__":
    main()