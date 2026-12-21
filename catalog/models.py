from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField("Название", max_length=120)
    slug = models.SlugField(unique=True, blank=True)
    icon = models.ImageField("Иконка", upload_to="categories/", blank=True, null=True)
    order = models.PositiveSmallIntegerField("Порядок", default=0)
    is_popular = models.BooleanField("Показывать в «Популярных категориях»", default=True)

    class Meta:
        verbose_name = "Категория"
        verbose_name_plural = "Категории"
        ordering = ("order", "name")

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:50]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Shop(models.Model):
    name = models.CharField("Название магазина", max_length=120)
    slug = models.SlugField(unique=True, blank=True)
    logo = models.ImageField("Логотип", upload_to="shops/", blank=True, null=True)
    is_featured = models.BooleanField("Показывать в «Магазин для вас»", default=True)

    class Meta:
        verbose_name = "Магазин"
        verbose_name_plural = "Магазины"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:50]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    title = models.CharField("Название", max_length=255)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField("Описание", blank=True)

    category = models.ForeignKey(
        Category, on_delete=models.PROTECT, related_name="products",
        verbose_name="Категория",
    )
    shop = models.ForeignKey(
        Shop, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="products", verbose_name="Магазин",
    )

    price = models.DecimalField("Цена", max_digits=10, decimal_places=2)
    old_price = models.DecimalField(
        "Старая цена", max_digits=10, decimal_places=2, null=True, blank=True,
    )

    rating = models.DecimalField("Рейтинг", max_digits=2, decimal_places=1, default=0)
    reviews_count = models.PositiveIntegerField("Отзывов", default=0)

    main_image = models.ImageField("Главное фото", upload_to="products/")
    hover_image = models.ImageField(
        "Фото при наведении", upload_to="products/", blank=True, null=True,
    )

    is_new = models.BooleanField("Новинка", default=False)
    is_recommended = models.BooleanField("Рекомендуемый", default=False)
    is_active = models.BooleanField("Активен", default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Товар"
        verbose_name_plural = "Товары"
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=["is_active", "is_new"]),
            models.Index(fields=["is_active", "is_recommended"]),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)[:60]
        super().save(*args, **kwargs)

    @property
    def discount_percent(self):
        if self.old_price and self.old_price > self.price:
            return int(round((1 - self.price / self.old_price) * 100))
        return None

    def __str__(self):
        return self.title


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="gallery",
    )
    image = models.ImageField(upload_to="products/gallery/")
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("order",)

    def __str__(self):
        return f"{self.product.title} — фото {self.order}"
