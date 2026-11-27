import json
from sqlalchemy.orm import Session
from app.models.user import User, Address
from app.models.product import Product
from app.models.coupon import Coupon
from app.models.order import Order
from app.services.auth import get_password_hash

INITIAL_PRODUCTS_DATA = [
  {
    "id": "abib-glutathiosome-dark-spot-pad",
    "name": "Abib Glutathiosome Dark Spot Pad (Vita Touch)",
    "sub_title": "98% Pure Glutathione Exosome Tone & Dark Spot Care",
    "category": "Skincare",
    "price": 28.0,
    "original_price": 34.0,
    "rating": 4.98,
    "review_count": 420,
    "volume": "220ml / 70 pads",
    "tag": "Best Seller",
    "image": "/products/abib-glutathiosome-dark-spot-pad.jpg",
    "gallery": ["/products/abib-glutathiosome-dark-spot-pad.jpg", "/products/abib-glutathiosome-pad-exosome.jpg", "/products/abib-flawless-glow-routine.jpg"],
    "description": "Korea's breakthrough 3-day dark spot toner pad infused with 98% pure glutathione encapsulated in exosome-like nanocarriers. Clinically proven to deliver 161.88% hyperpigmentation improvement.",
    "short_description": "98% pure glutathione exosome toner pads for 3-day dark spot fading.",
    "key_benefits": ["Clinically verified 161.88% hyperpigmentation improvement", "Visible dark spot reduction in just 3 days", "98% pure glutathione exosome technology"],
    "ingredients_list": ["Glutathione (98% Pure)", "Niacinamide (Vitamin B3)", "Ascorbic Acid (Vitamin C)", "Sodium Hyaluronate"],
    "usage_directions": "Gently wipe pad across cleansed face following skin texture.",
    "skin_type": ["Dull Skin", "Pigmentation", "Uneven Tone", "All Skin Types"],
    "texture": "Embossed Biodegradable Cotton Pad soaked in micro-exosome serum",
    "in_stock": True,
    "stock_count": 85,
  },
  {
    "id": "abib-glutathiosome-dark-spot-serum",
    "name": "Abib Glutathiosome Dark Spot Serum (Vita Drop)",
    "sub_title": "Deep Shot Ampoule with Encapsulated Glutathione Micro-Beads",
    "category": "Serums",
    "price": 30.0,
    "original_price": 38.0,
    "rating": 4.96,
    "review_count": 315,
    "volume": "50ml / 1.69 fl. oz.",
    "tag": "Award Winner",
    "image": "/products/abib-glutathiosome-dark-spot-serum.jpg",
    "gallery": ["/products/abib-glutathiosome-dark-spot-serum.jpg", "/products/abib-flawless-glow-routine.jpg"],
    "description": "Intensive concentrated brightening ampoule with suspended glutathione vitamin beads. Rapidly absorbs to break down stubborn sun marks, melasma, and hyperpigmentation clusters.",
    "short_description": "Micro-bead glutathione serum for glass-skin clarity.",
    "key_benefits": ["Breaks down stubborn pigment deposits", "Absorbs deep into epidermal layers", "Delivers radiant glass skin clarity"],
    "ingredients_list": ["Glutathione (98% Pure Exosomes)", "Niacinamide (5%)", "Ascorbic Acid", "Tranexamic Acid"],
    "usage_directions": "Dispense 2-3 drops directly onto face and pat gently until beads dissolve.",
    "skin_type": ["Hyperpigmentation", "Melasma & Spots", "Dull Skin"],
    "texture": "Suspension Ampoule with micro-dissolving gold beads",
    "in_stock": True,
    "stock_count": 60,
  },
  {
    "id": "abib-flawless-glow-routine-set",
    "name": "Abib Flawless Glow Routine Set (Pad + Serum Duo)",
    "sub_title": "Clinically Proven 161.88% Hyperpigmentation Synergy Treatment",
    "category": "Skincare",
    "price": 52.0,
    "original_price": 72.0,
    "rating": 5.0,
    "review_count": 180,
    "volume": "220ml Pad + 50ml Serum",
    "tag": "Cellular Exclusive",
    "image": "/products/abib-flawless-glow-routine.jpg",
    "gallery": ["/products/abib-flawless-glow-routine.jpg", "/products/abib-glutathiosome-dark-spot-pad.jpg", "/products/abib-glutathiosome-dark-spot-serum.jpg"],
    "description": "The ultimate clinical hyperpigmentation routine combining the Vita Touch Dark Spot Toner Pad and the Vita Drop Deep Shot Ampoule for synergistic pigment inhibition.",
    "short_description": "Complete 2-step clinical routine for radical dark spot correction.",
    "key_benefits": ["Synergistic 161.88% hyperpigmentation reduction", "Saves 28% compared to individual items", "Dual-action exosome delivery"],
    "ingredients_list": ["Pure Glutathione (98%)", "Niacinamide (5%)", "Vitamin C", "Hyaluronic Acid"],
    "usage_directions": "Step 1: Smooth toner pad over skin. Step 2: Apply 3 drops of ampoule.",
    "skin_type": ["Hyperpigmentation", "Melasma", "Uneven Complexion"],
    "texture": "Complete 2-Step Routine",
    "in_stock": True,
    "stock_count": 40,
  },
  {
    "id": "abib-heartleaf-teca-capsule-serum",
    "name": "Abib Heartleaf TECA Capsule Calming Serum",
    "sub_title": "Centella Asiatica + Heartleaf Barrier Soothing Essence",
    "category": "Serums",
    "price": 27.0,
    "original_price": 32.0,
    "rating": 4.92,
    "review_count": 240,
    "volume": "50ml",
    "tag": "Best Seller",
    "image": "/products/abib-heartleaf-teca-serum.jpg",
    "gallery": ["/products/abib-heartleaf-teca-serum.jpg"],
    "description": "Rapid cooling and redness-calming serum with micro-encapsulated Titrated Extract of Centella Asiatica (TECA) and Korean heartleaf for distressed, acne-prone, and rosacea skin.",
    "short_description": "Micro-capsule TECA heartleaf serum for instant irritation relief.",
    "key_benefits": ["Instant skin cooling & redness relief", "Strengthens weakened moisture barriers", "Non-comedogenic and gentle"],
    "ingredients_list": ["Houttuynia Cordata (Heartleaf) Extract (70%)", "TECA", "Madecassoside", "Panthenol"],
    "usage_directions": "Apply 2-3 drops morning and night to calm flared or sensitive skin.",
    "skin_type": ["Sensitive", "Acne & Blemishes", "Rosacea & Redness"],
    "texture": "Lightweight cooling fluid with soothing micro-capsules",
    "in_stock": True,
    "stock_count": 75,
  },
  {
    "id": "anua-azelaic-acid-10-hyaluron-serum",
    "name": "Anua Azelaic Acid 10% + Hyaluron Redness Soothing Serum",
    "sub_title": "Targeted Blemish, Erythema & Post-Acne Mark Calming Solution",
    "category": "Serums",
    "price": 26.0,
    "original_price": 32.0,
    "rating": 4.95,
    "review_count": 390,
    "volume": "30ml / 1.01 fl. oz.",
    "tag": "Best Seller",
    "image": "/products/anua-azelaic-acid-10.jpg",
    "gallery": ["/products/anua-azelaic-acid-10.jpg"],
    "description": "Clinical 10% high-potency azelaic acid infused with multi-depth hyaluronic acid and soothing zinc PCA to target persistent redness, inflammatory blemishes, rosacea, and post-breakout discoloration.",
    "short_description": "10% azelaic acid blemish and redness soothing serum.",
    "key_benefits": ["Fades red post-acne erythema (PIE)", "Soothes active breakouts & rosacea flare-ups", "Gentle non-drying formula"],
    "ingredients_list": ["Azelaic Acid (10%)", "Sodium Hyaluronate", "Zinc PCA", "Centella Asiatica Extract"],
    "usage_directions": "Apply a pea-sized amount onto target redness zones or full face after cleansing.",
    "skin_type": ["Acne-Prone", "Rosacea & Redness", "Sensitive Skin"],
    "texture": "Silky featherweight green hydrating gel-serum",
    "in_stock": True,
    "stock_count": 90,
  },
  {
    "id": "anua-heartleaf-77-soothing-toner",
    "name": "Anua Heartleaf 77% Soothing Toner",
    "sub_title": "Korea's #1 Ranked Sensitive Skin Sub-Acidic Calming Toner",
    "category": "Skincare",
    "price": 23.0,
    "original_price": 28.0,
    "rating": 4.94,
    "review_count": 850,
    "volume": "250ml / 8.45 fl. oz.",
    "tag": "Award Winner",
    "image": "/products/anua-heartleaf-77-toner.jpg",
    "gallery": ["/products/anua-heartleaf-77-toner.jpg"],
    "description": "Korea's celebrated #1 soothing toner powered by 77% pure Korean heartleaf extract farmed in clean Jirisan. Regulates sebum balance, cools skin temperature, and immediately halts irritation.",
    "short_description": "Korea's #1 best-selling sub-acidic 77% heartleaf calming toner.",
    "key_benefits": ["77% pure Houttuynia Cordata extract", "Balances sebum and clarifies pores", "Sub-acidic pH 5.5"],
    "ingredients_list": ["Houttuynia Cordata Extract (77%)", "Centella Asiatica Extract", "Panthenol", "Betaine"],
    "usage_directions": "Pour onto hands or cotton pad and gently pat into skin after cleansing.",
    "skin_type": ["Acne-Prone", "Irritated", "Oily & Combination", "Sensitive"],
    "texture": "Clear refreshing watery liquid",
    "in_stock": True,
    "stock_count": 110,
  },
  {
    "id": "cosrx-advanced-snail-96-mucin-power-essence",
    "name": "COSRX Advanced Snail 96 Mucin Power Essence",
    "sub_title": "96.3% Filtered Snail Secretion Barrier Repair & Elasticity Booster",
    "category": "Serums",
    "price": 22.0,
    "original_price": 27.0,
    "rating": 4.97,
    "review_count": 1240,
    "volume": "100ml / 3.38 fl. oz.",
    "tag": "Best Seller",
    "image": "/products/cosrx-snail-96-essence.jpg",
    "gallery": ["/products/cosrx-snail-96-essence.jpg"],
    "description": "Global holy grail essence formulated with 96.3% snail secretion filtrate to deeply repair damaged skin barriers, plump dehydration lines, and impart enduring glass skin radiance.",
    "short_description": "Iconic 96.3% snail secretion essence for extreme hydration and repair.",
    "key_benefits": ["Intense barrier reconstruction", "Smooths rough uneven skin texture", "Weightless non-greasy finish"],
    "ingredients_list": ["Snail Secretion Filtrate (96.3%)", "Sodium Hyaluronate", "Allantoin", "Panthenol", "Arginine"],
    "usage_directions": "Pump 2-3 times onto palms and gently press across face until fully absorbed.",
    "skin_type": ["Dehydrated", "Dull Skin", "Acne Scars", "All Skin Types"],
    "texture": "Rich viscous soothing gel essence",
    "in_stock": True,
    "stock_count": 130,
  },
  {
    "id": "cosrx-advanced-snail-92-all-in-one-cream",
    "name": "COSRX Advanced Snail 92 All in One Cream",
    "sub_title": "92% High-Density Snail Mucin Moisture Barrier Cream",
    "category": "Moisturizers",
    "price": 24.0,
    "original_price": 29.0,
    "rating": 4.91,
    "review_count": 520,
    "volume": "100g / 3.52 oz.",
    "tag": "Best Seller",
    "image": "/products/cosrx-snail-92-cream.jpg",
    "gallery": ["/products/cosrx-snail-92-cream.jpg"],
    "description": "Multi-action lightweight moisturizer infused with 92% snail secretion filtrate that locks in deep cellular hydration, boosts collagen recovery, and restores youthful spring.",
    "short_description": "92% snail mucin all-in-one moisturizing cream for plump skin.",
    "key_benefits": ["Locks in moisture without pore-clogging heaviness", "Soothes irritated redness", "Accelerates cellular recovery"],
    "ingredients_list": ["Snail Secretion Filtrate (92%)", "Betaine", "Caprylic/Capric Triglyceride", "Sodium Hyaluronate"],
    "usage_directions": "Apply as final step of skincare routine. Smooth over entire face.",
    "skin_type": ["Dry", "Combination", "Sensitive Skin"],
    "texture": "Stretchy lightweight jelly-cream",
    "in_stock": True,
    "stock_count": 80,
  },
  {
    "id": "beauty-of-joseon-relief-sun-rice-probiotics",
    "name": "Beauty of Joseon Relief Sun: Rice + Probiotics SPF 50+ PA++++",
    "sub_title": "Organic Hanbang Chemical Sunscreen with 30% Rice Extract",
    "category": "Sunscreen",
    "price": 17.0,
    "original_price": 21.0,
    "rating": 4.99,
    "review_count": 1650,
    "volume": "50ml / 1.69 fl. oz.",
    "tag": "Best Seller",
    "image": "/products/beauty-of-joseon-relief-sun.jpg",
    "gallery": ["/products/beauty-of-joseon-relief-sun.jpg"],
    "description": "World-famous organic SPF 50+ broad-spectrum sunscreen combining 30% Korean rice bran extract and fermented grain probiotics. Glides on like a light moisturizer with zero white cast.",
    "short_description": "Award-winning Hanbang rice sunscreen with SPF 50+ PA++++.",
    "key_benefits": ["Broad-spectrum UVA/UVB SPF 50+ PA++++ protection", "Zero white cast and zero greasy residue", "30% rice extract"],
    "ingredients_list": ["Rice Extract (30%)", "Grain Probiotics Ferment", "Niacinamide", "Glycerin"],
    "usage_directions": "Apply evenly over face and neck 15 minutes before sun exposure.",
    "skin_type": ["All Skin Types", "Dry", "Sensitive"],
    "texture": "Moisturizing light lotion that melts into skin",
    "in_stock": True,
    "stock_count": 150,
  },
  {
    "id": "the-ordinary-niacinamide-10-zinc-1",
    "name": "The Ordinary Niacinamide 10% + Zinc 1%",
    "sub_title": "High-Strength Vitamin and Mineral Blemish Formula",
    "category": "Serums",
    "price": 12.0,
    "original_price": 15.0,
    "rating": 4.88,
    "review_count": 910,
    "volume": "30ml / 1 fl. oz.",
    "tag": "Best Seller",
    "image": "/products/the-ordinary-niacinamide-10.jpg",
    "gallery": ["/products/the-ordinary-niacinamide-10.jpg"],
    "description": "Pure 10% clinical niacinamide synergized with 1% zinc PCA to visibly reduce sebum congestion, tighten enlarged pores, and clarify troubled complexion texture.",
    "short_description": "10% niacinamide + 1% zinc PCA for oil control and pore reduction.",
    "key_benefits": ["Regulates excess sebum production", "Minimizes enlarged pores", "Evens out blemish marks"],
    "ingredients_list": ["Niacinamide (10%)", "Zinc PCA (1%)", "Tamarindus Indica Seed Gum", "Pentylene Glycol"],
    "usage_directions": "Apply a few drops morning and evening before heavier creams.",
    "skin_type": ["Oily", "Blemish-Prone", "Congested Skin"],
    "texture": "Lightweight water-based serum",
    "in_stock": True,
    "stock_count": 95,
  },
  {
    "id": "medicube-zero-pore-pad-2",
    "name": "Medicube Zero Pore Pad 2.0",
    "sub_title": "Dual-Textured AHA/BHA Sebum Clearing & Pore Tightening Toner Pads",
    "category": "Skincare",
    "price": 29.0,
    "original_price": 36.0,
    "rating": 4.93,
    "review_count": 480,
    "volume": "155g / 70 pads",
    "tag": "Award Winner",
    "image": "/products/medicube-zero-pore-pad.jpg",
    "gallery": ["/products/medicube-zero-pore-pad.jpg"],
    "description": "Clinically proven pore care toner pads certified to reduce sebum by 47.1% and tighten enlarged pores. Infused with natural AHA and BHA complex plus patented Anti-Sebum P.",
    "short_description": "Clinically certified AHA/BHA pore tightening and sebum clearing pads.",
    "key_benefits": ["Clinically proven pore tightening in 2 weeks", "Removes dead keratin and excess sebum", "Dual-textured pad"],
    "ingredients_list": ["White Willow Bark Extract (Natural BHA)", "Lactic Acid (AHA)", "Anti-Sebum P Complex", "Evening Primrose Extract"],
    "usage_directions": "After washing face, wipe with embossed side, then gently wipe with smooth side.",
    "skin_type": ["Enlarged Pores", "Excess Sebum", "Rough Skin"],
    "texture": "Dual-sided embossed cotton pads soaked in clarifying essence",
    "in_stock": True,
    "stock_count": 65,
  },
  {
    "id": "bioderma-sensibio-h2o-micellar-water",
    "name": "Bioderma Sensibio H2O Micellar Water",
    "sub_title": "Dermatological Soothing Cleanser & Makeup Remover for Sensitive Skin",
    "category": "Cleansers",
    "price": 19.0,
    "original_price": 24.0,
    "rating": 4.96,
    "review_count": 780,
    "volume": "500ml / 16.7 fl. oz.",
    "tag": "Best Seller",
    "image": "/products/bioderma-sensibio-h2o.jpg",
    "gallery": ["/products/bioderma-sensibio-h2o.jpg"],
    "description": "The world's benchmark dermatological micellar water formulated at physiological pH 5.5 with biomimetic micelles that cleanse 99% of makeup, impurities, and fine particles without disturbing the skin barrier.",
    "short_description": "World-famous soothing micellar cleansing water for sensitive skin.",
    "key_benefits": ["Removes 99% of makeup and pollution particles", "Respects skin's biological balance at pH 5.5", "Hypoallergenic and fragrance-free"],
    "ingredients_list": ["PEG-6 Caprylic/Capric Glycerides", "Cucumis Sativus (Cucumber) Fruit Extract", "Mannitol", "Xylitol", "Rhamnose"],
    "usage_directions": "Soak a cotton pad and gently cleanse and remove makeup from face and eyes. No rinsing required.",
    "skin_type": ["Sensitive", "Reactive", "All Skin Types"],
    "texture": "Water-clear gentle solution",
    "in_stock": True,
    "stock_count": 90,
  },
  {
    "id": "laneige-lip-sleeping-mask-berry",
    "name": "Laneige Lip Sleeping Mask (Berry)",
    "sub_title": "Overnight Moisture Wrap with Berry Fruit Complex & Vitamin C",
    "category": "Beauty Essentials",
    "price": 24.0,
    "original_price": 28.0,
    "rating": 4.98,
    "review_count": 1420,
    "volume": "20g / 0.70 oz.",
    "tag": "Best Seller",
    "image": "/products/laneige-lip-sleeping-mask.jpg",
    "gallery": ["/products/laneige-lip-sleeping-mask.jpg"],
    "description": "Iconic K-Beauty lip treatment enriched with antioxidant-rich Berry Fruit Complex, Vitamin C, and coconut oil to dissolve flaky dry skin overnight and reveal irresistibly smooth lips.",
    "short_description": "Overnight berry treatment mask for smooth and supple lips.",
    "key_benefits": ["Melts dead lip skin overnight", "Delivers rich antioxidant hydration", "Signature sweet berry aroma"],
    "ingredients_list": ["Berry Fruit Complex (Strawberry, Raspberry, Cranberry, Blueberry)", "Vitamin C", "Coconut Oil", "Shea Butter"],
    "usage_directions": "Before bed, apply generously to lips using applicator spatula. Gently wipe off excess in morning.",
    "skin_type": ["Dry Lips", "Chapped Lips", "All Skin Types"],
    "texture": "Rich balmy berry butter that melts onto lips",
    "in_stock": True,
    "stock_count": 120,
  }
]

def seed_database(db: Session):
    """Seed SQLite database on startup if empty"""
    # 1. Seed Products
    if db.query(Product).count() == 0:
        print("🌱 Seeding 13 authentic Grace Beauty Store formulations...")
        for p in INITIAL_PRODUCTS_DATA:
            product = Product(
                id=p["id"],
                name=p["name"],
                sub_title=p["sub_title"],
                category=p["category"],
                price=p["price"],
                original_price=p["original_price"],
                rating=p["rating"],
                review_count=p["review_count"],
                volume=p["volume"],
                tag=p["tag"],
                image=p["image"],
                gallery=json.dumps(p["gallery"]),
                description=p["description"],
                short_description=p["short_description"],
                key_benefits=json.dumps(p["key_benefits"]),
                ingredients_list=json.dumps(p["ingredients_list"]),
                usage_directions=p["usage_directions"],
                skin_type=json.dumps(p["skin_type"]),
                texture=p["texture"],
                in_stock=p["in_stock"],
                stock_count=p["stock_count"],
            )
            db.add(product)
        db.commit()
        print("✅ Products seeded successfully.")

    # 2. Seed Admin & Customer Users
    admin_user = db.query(User).filter(User.email == "admin@gracecosmetics.com").first()
    if not admin_user:
        print("🌱 Creating default Grace Beauty Admin...")
        admin = User(
            uid="admin-001",
            email="admin@gracecosmetics.com",
            hashed_password=get_password_hash("admin123"),
            display_name="Grace Admin",
            role="admin",
            phone="+91 98765 43210",
            is_active=True
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)

        # Admin address
        addr = Address(
            id="addr-admin-1",
            user_id=admin.id,
            full_name="Grace Cosmetics Store Admin",
            phone="+91 98765 43210",
            street_address="Grace Beauty Studio, Luxury Lane 14",
            apartment="Suite 401",
            city="Kochi",
            state="Kerala",
            postal_code="682001",
            country="India",
            is_default=True
        )
        db.add(addr)
        db.commit()
        print("✅ Admin user created (admin@gracecosmetics.com / admin123).")

    customer_user = db.query(User).filter(User.email == "aisha.sharma@example.com").first()
    if not customer_user:
        print("🌱 Creating default Demo Customer...")
        customer = User(
            uid="cust-101",
            email="aisha.sharma@example.com",
            hashed_password=get_password_hash("customer123"),
            display_name="Aisha Sharma",
            role="customer",
            phone="+91 91234 56789",
            is_active=True
        )
        db.add(customer)
        db.commit()
        db.refresh(customer)

        addr = Address(
            id="addr-cust-1",
            user_id=customer.id,
            full_name="Aisha Sharma",
            phone="+91 91234 56789",
            street_address="702 Lotus Boulevard, Marine Drive",
            apartment="Tower B, 7th Floor",
            city="Kochi",
            state="Kerala",
            postal_code="682011",
            country="India",
            is_default=True
        )
        db.add(addr)
        db.commit()
        print("✅ Demo customer created (aisha.sharma@example.com / customer123).")

    # 3. Seed Promotional Coupons
    if db.query(Coupon).count() == 0:
        coupons = [
            Coupon(code="GRACE10", discount_percent=10.0, min_order=25.0, description="10% off on all authentic skincare orders above $25", is_active=True),
            Coupon(code="GLOW20", discount_percent=20.0, min_order=50.0, description="20% off on luxury glowing routines over $50", is_active=True),
            Coupon(code="WELCOME15", discount_percent=15.0, min_order=30.0, description="15% off first order for new Grace Beauty members", is_active=True),
        ]
        db.add_all(coupons)
        db.commit()
        print("✅ Coupons seeded successfully.")

    # 4. Seed Initial Orders
    if db.query(Order).count() == 0:
        order1 = Order(
            order_number="GBS-98241",
            user_id="cust-101",
            customer_name="Aisha Sharma",
            customer_email="aisha.sharma@example.com",
            customer_phone="+91 91234 56789",
            shipping_address=json.dumps({
                "fullName": "Aisha Sharma",
                "phone": "+91 91234 56789",
                "streetAddress": "702 Lotus Boulevard, Marine Drive",
                "city": "Kochi",
                "state": "Kerala",
                "postalCode": "682011",
                "country": "India"
            }),
            items=json.dumps([
                {"product": {"id": "abib-glutathiosome-dark-spot-pad", "name": "Abib Glutathiosome Dark Spot Pad (Vita Touch)", "price": 28.0, "image": "/products/abib-glutathiosome-dark-spot-pad.jpg"}, "quantity": 1},
                {"product": {"id": "abib-glutathiosome-dark-spot-serum", "name": "Abib Glutathiosome Dark Spot Serum (Vita Drop)", "price": 30.0, "image": "/products/abib-glutathiosome-dark-spot-serum.jpg"}, "quantity": 1}
            ]),
            subtotal=58.0,
            shipping_fee=0.0,
            discount=5.8,
            total=52.2,
            payment_method="card_test",
            payment_status="paid",
            order_status="delivered",
            coupon_code="GRACE10",
            estimated_delivery="Nov 23, 2026"
        )
        db.add(order1)
        db.commit()
        print("✅ Initial orders seeded.")
