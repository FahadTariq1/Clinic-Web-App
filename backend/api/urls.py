from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from api.authentication import StaffLoginView
from .views import AppointmentViewSet


router = DefaultRouter()

router.register(
    "appointments",
    AppointmentViewSet,
    basename="appointment"
)


urlpatterns = [
    path("", include(router.urls)),
    path("login/", StaffLoginView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]