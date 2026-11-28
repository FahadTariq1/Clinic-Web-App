from django.db import models


class Appointment(models.Model):
    class Doctor(models.TextChoices):
        Ali = "dr_ali", "Dr. Ali — Cardiology"
        Sara = "dr_sara", "Dr. Sara — General Medicine"
        Usman = "dr_usman", "Dr. Usman — Pediatrics"

    class Status(models.TextChoices):
        BOOKED = "booked", "Booked"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    patient_name = models.CharField(max_length=150)
    patient_phone = models.CharField(max_length=20)
    patient_email = models.EmailField(blank=True)
    doctor = models.CharField(max_length=32, choices=Doctor.choices)
    date = models.DateField()
    time = models.TimeField()
    reason = models.TextField(blank=True)
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.BOOKED,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date", "time"]
        constraints = [
            models.UniqueConstraint(
                fields=["doctor", "date", "time"],
                condition=models.Q(status="booked"),
                name="unique_booked_doctor_slot",
            )
        ]

    def __str__(self):
        return f"{self.patient_name} — {self.get_doctor_display()} ({self.date} {self.time})"
