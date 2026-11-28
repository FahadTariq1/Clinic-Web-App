
from datetime import time

from django.utils import timezone
from rest_framework import serializers

from .models import Appointment


class AppointmentSerializer(serializers.ModelSerializer):

    doctor_display = serializers.CharField(
        source="get_doctor_display",
        read_only=True
    )

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True
    )

    class Meta:
        model = Appointment

        fields = [
            "id",
            "patient_name",
            "patient_phone",
            "patient_email",
            "doctor",
            "doctor_display",
            "date",
            "time",
            "reason",
            "status",
            "status_display",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    # Phone number validation: 10 to 13 digits
    def validate_patient_phone(self, value):

        if not value.isdigit():
            raise serializers.ValidationError(
                "Phone number must contain digits only."
            )

        if not 10 <= len(value) <= 13:
            raise serializers.ValidationError(
                "Phone number must be between 10 and 13 digits."
            )

        return value

    def validate(self, attrs):

        current_status = attrs.get(
            "status",
            getattr(
                self.instance,
                "status",
                Appointment.Status.BOOKED
            )
        )

        # Cancellation and completion do not require
        # booking schedule validation.
        if current_status != Appointment.Status.BOOKED:
            return attrs

        doctor = attrs.get(
            "doctor",
            getattr(self.instance, "doctor", None)
        )

        date = attrs.get(
            "date",
            getattr(self.instance, "date", None)
        )

        appointment_time = attrs.get(
            "time",
            getattr(self.instance, "time", None)
        )

        today = timezone.localdate()
        now = timezone.localtime()

        # 1. Prevent past-date appointments
        if date and date < today:
            raise serializers.ValidationError({
                "date": (
                    "Appointments cannot be booked "
                    "for past dates."
                )
            })

        # 2. Prevent past-time appointments on the current date
        if date == today and appointment_time:

            current_time = now.time().replace(
                second=0,
                microsecond=0
            )

            if appointment_time <= current_time:
                raise serializers.ValidationError({
                    "time": (
                        "Appointments cannot be booked "
                        "for past times."
                    )
                })

        # 3. Prevent Sunday appointments
        if date and date.weekday() == 6:

            doctor_name = Appointment.Doctor(doctor).label

            raise serializers.ValidationError({
                "date": (
                    f"Appointment booking is not available for "
                    f"{doctor_name} on Sundays. "
                    "The clinic is open Monday to Saturday, "
                    "9:00 AM to 5:00 PM."
                )
            })

        # 4. Validate clinic working hours
        if appointment_time:

            if not (
                time(9, 0) <= appointment_time < time(17, 0)
            ):

                raise serializers.ValidationError({
                    "time": (
                        "Appointments are available from "
                        "9:00 AM to 5:00 PM."
                    )
                })

        # 5. Prevent duplicate appointments
        if doctor and date and appointment_time:

            booked = Appointment.objects.filter(
                doctor=doctor,
                date=date,
                time=appointment_time,
                status=Appointment.Status.BOOKED
            )

            if self.instance:
                booked = booked.exclude(
                    pk=self.instance.pk
                )

            if booked.exists():

                raise serializers.ValidationError({
                    "time": (
                        "This slot is already booked "
                        "for the selected doctor."
                    )
                })

        return attrs


class AvailableSlotQuerySerializer(serializers.Serializer):

    doctor = serializers.ChoiceField(
        choices=Appointment.Doctor.choices
    )

    date = serializers.DateField()


class AvailableSlotSerializer(serializers.Serializer):

    doctor = serializers.CharField()
    doctor_display = serializers.CharField()
    date = serializers.DateField()

    times = serializers.ListField(
        child=serializers.TimeField(format="%H:%M")
    )
