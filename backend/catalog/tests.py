from io import StringIO

from django.contrib.auth.models import User
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from rest_framework.authtoken.models import Token

from catalog.management.commands.import_sample_catalog import CATEGORIES, PRODUCTS
from catalog.models import Category, Product
from inventory.models import StockItem


class ImportSampleCatalogTests(TestCase):
    def test_import_creates_categories_products_and_valid_stock(self):
        self.assertEqual(len({category[0] for category in CATEGORIES}), len(CATEGORIES))
        self.assertEqual(len({product[0] for product in PRODUCTS}), len(PRODUCTS))
        self.assertEqual({product[1] for product in PRODUCTS}, {category[0] for category in CATEGORIES})

        call_command("import_sample_catalog", stdout=StringIO())

        self.assertEqual(Category.objects.count(), 6)
        self.assertEqual(Product.objects.count(), 40)
        self.assertEqual(StockItem.objects.count(), 40)
        self.assertTrue(all(sku.startswith("SMP-DF-") for sku, *_ in PRODUCTS))
        self.assertTrue(
            all(
                description.startswith("نمونهٔ نمایشی؛")
                for _, _, _, description, _, _ in PRODUCTS
            )
        )
        self.assertFalse(StockItem.objects.exclude(reserved=0).exists())
        self.assertTrue(all(stock.on_hand >= stock.reserved for stock in StockItem.objects.all()))

    def test_repeated_import_does_not_duplicate_or_overwrite_sample_records(self):
        call_command("import_sample_catalog", stdout=StringIO())
        product = Product.objects.get(sku=PRODUCTS[0][0])
        stock = StockItem.objects.get(product=product)
        product.name = "ویرایش محلی برای آزمون عدم بازنویسی"
        product.price_irr = 777000
        product.save()
        stock.on_hand = 9
        stock.save()

        call_command("import_sample_catalog", stdout=StringIO())

        self.assertEqual(Category.objects.count(), 6)
        self.assertEqual(Product.objects.count(), 40)
        self.assertEqual(StockItem.objects.count(), 40)
        product.refresh_from_db()
        stock.refresh_from_db()
        self.assertEqual(product.name, "ویرایش محلی برای آزمون عدم بازنویسی")
        self.assertEqual(product.price_irr, 777000)
        self.assertEqual(stock.on_hand, 9)

    def test_existing_product_with_sample_sku_is_never_replaced(self):
        category = Category.objects.create(name="دفتر و کاغذ", slug="notebooks-paper")
        product = Product.objects.create(
            category=category,
            name="کالای موجود",
            sku=PRODUCTS[0][0],
            description="اطلاعات موجود",
            price_irr=123000,
        )
        StockItem.objects.create(product=product, on_hand=4)

        call_command("import_sample_catalog", stdout=StringIO())

        product.refresh_from_db()
        self.assertEqual(product.name, "کالای موجود")
        self.assertEqual(product.description, "اطلاعات موجود")
        self.assertEqual(product.price_irr, 123000)
        self.assertEqual(StockItem.objects.get(product=product).on_hand, 4)

    def test_inactive_existing_category_aborts_without_partial_import(self):
        Category.objects.create(name="دسته غیرفعال", slug="writing-tools", active=False)

        with self.assertRaises(CommandError):
            call_command("import_sample_catalog", stdout=StringIO())

        self.assertEqual(Category.objects.count(), 1)
        self.assertEqual(Product.objects.count(), 0)
        self.assertEqual(StockItem.objects.count(), 0)


class CatalogApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_sample_catalog", stdout=StringIO())

    def test_list_response_and_empty_stock_availability_shape(self):
        response = self.client.get("/api/catalog/products?page=1&page_size=100")

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["count"], 40)
        self.assertEqual(body["page"], 1)
        self.assertEqual(body["page_size"], 100)
        self.assertEqual(len(body["results"]), 40)
        self.assertEqual(
            set(body["results"][0]),
            {"id", "name", "sku", "description", "price_irr", "category", "in_stock"},
        )
        self.assertIsInstance(body["results"][0]["in_stock"], bool)
        stock_by_sku = {item["sku"]: item["in_stock"] for item in body["results"]}
        self.assertTrue(stock_by_sku["SMP-DF-NB-001"])
        self.assertFalse(stock_by_sku["SMP-DF-NB-005"])

    def test_category_filter_and_pagination(self):
        category = Category.objects.get(slug="writing-tools")
        filtered = self.client.get(
            "/api/catalog/products",
            {"category_id": category.pk, "page": 1, "page_size": 100},
        )
        page = self.client.get("/api/catalog/products?page=1&page_size=9")
        last_page = self.client.get("/api/catalog/products?page=5&page_size=9")

        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(filtered.json()["count"], 7)
        self.assertTrue(all(item["category"]["id"] == category.pk for item in filtered.json()["results"]))
        self.assertEqual(page.json()["count"], 40)
        self.assertEqual(len(page.json()["results"]), 9)
        self.assertEqual(len(last_page.json()["results"]), 4)

    def test_product_detail_matches_list_and_missing_stock_is_unavailable(self):
        product = Product.objects.get(sku=PRODUCTS[0][0])
        listed = self.client.get("/api/catalog/products")
        detail = self.client.get(f"/api/catalog/products/{product.pk}")

        self.assertEqual(detail.status_code, 200)
        listed_product = next(item for item in listed.json()["results"] if item["id"] == product.pk)
        self.assertEqual(detail.json(), listed_product)

        product.stock.delete()
        detail_without_stock = self.client.get(f"/api/catalog/products/{product.pk}")
        self.assertFalse(detail_without_stock.json()["in_stock"])


class InventoryFilterApiTests(TestCase):
    def test_product_filter_is_accepted_and_returns_only_matching_stock(self):
        call_command("import_sample_catalog", stdout=StringIO())
        product = Product.objects.get(sku=PRODUCTS[0][0])
        token = Token.objects.create(
            user=User.objects.create_user(
                username="inventory-test",
                is_staff=True,
            )
        )

        response = self.client.get(
            "/api/inventory/items",
            {"product_id": product.pk},
            HTTP_AUTHORIZATION=f"Token {token.key}",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 1)
        self.assertEqual(response.json()["results"][0]["product_id"], product.pk)
