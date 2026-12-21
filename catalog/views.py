from django.db import models
from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import Category, Shop, Product
from .serializers import CategorySerializer, ShopSerializer, ProductSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.filter(is_popular=True)
    serializer_class = CategorySerializer
    lookup_field = "slug"


class ShopViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Shop.objects.filter(is_featured=True)
    serializer_class = ShopSerializer
    lookup_field = "slug"


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Product.objects.filter(is_active=True).select_related("category", "shop")
    serializer_class = ProductSerializer
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["category__slug", "shop__slug", "is_new", "is_recommended"]
    search_fields = ["title", "description"]
    ordering_fields = ["price", "created_at", "rating"]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.query_params.get("on_sale") == "true":
            qs = qs.filter(old_price__isnull=False, old_price__gt=models.F("price"))
        return qs