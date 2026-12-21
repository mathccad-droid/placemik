from rest_framework import serializers
from .models import Category, Shop, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug", "icon", "is_popular")


class ShopSerializer(serializers.ModelSerializer):
    preview_images = serializers.SerializerMethodField()

    class Meta:
        model = Shop
        fields = ("id", "name", "slug", "logo", "preview_images")

    def get_preview_images(self, obj):
        qs = obj.products.filter(is_active=True)[:3]
        return [p.main_image.url for p in qs if p.main_image]


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    shop = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    discount_percent = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = (
            "id", "title", "slug", "description",
            "category", "shop",
            "price", "old_price", "discount_percent",
            "rating", "reviews_count",
            "main_image", "hover_image",
            "is_new", "is_recommended",
        )