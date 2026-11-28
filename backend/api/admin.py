from django.contrib import admin

from .models import Appointment


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = (
        "patient_name",
        "doctor",
        "date",
        "time",
        "status",
        "patient_phone",
    )
    list_filter = ("doctor", "status", "date")
    search_fields = ("patient_name", "patient_phone", "patient_email")
