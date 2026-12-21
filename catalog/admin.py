from django.contrib import admin
from .models import Category, Shop, Product, ProductImage


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_popular", "order")
    list_editable = ("is_popular", "order")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Shop)
class ShopAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_featured")
    list_editable = ("is_featured",)
    prepopulated_fields = {"slug": ("name",)}


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "title", "category", "shop", "price", "old_price",
        "discount_percent", "is_new", "is_recommended", "is_active",
    )
    list_filter = ("is_active", "is_new", "is_recommended", "category", "shop")
    search_fields = ("title", "description")
    list_editable = ("is_active", "is_new", "is_recommended")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [ProductImageInline]

    @admin.display(description="Скидка %")
    def discount_percent(self, obj):
        return obj.discount_percent or "—"
