from django.urls import path

from . import views

urlpatterns = [
    path("health/", views.health),
    path("me/", views.me),
    path("categories/", views.categories),
    path("listings/", views.listings),
    path("listings/<int:listing_id>/", views.listing_detail),
    path("listings/<int:listing_id>/messages/", views.listing_messages),
    path("my/listings/", views.my_listings),
    path("messages/", views.inbox),
    path("analytics/listings-per-category/", views.analytics_by_category),
    path("admin/dashboard/", views.admin_dashboard),
    path("admin/users/", views.admin_users),
    path("admin/listings/", views.admin_listings),
    path("admin/messages/", views.admin_messages),
    path("sellers/", views.sellers),
]
