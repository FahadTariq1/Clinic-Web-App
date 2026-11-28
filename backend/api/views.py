
from datetime import datetime, time, timedelta
from django.db.models import Q

from django.db import IntegrityError, transaction

from rest_framework import status, viewsets, serializers
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Appointment
from .serializers import (
    AppointmentSerializer,
    AvailableSlotQuerySerializer,
    AvailableSlotSerializer,
)


class AppointmentViewSet(viewsets.ModelViewSet):

    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        queryset = Appointment.objects.all()

        doctor = self.request.query_params.get("doctor")
        date = self.request.query_params.get("date")
        status = self.request.query_params.get("status")
        search = self.request.query_params.get("search")

        if doctor:
            queryset = queryset.filter(doctor=doctor)

        if date:
            queryset = queryset.filter(date=date)

        if status:
            queryset = queryset.filter(status=status)

        # Search by patient name or phone number
        if search:
            queryset = queryset.filter(
                Q(patient_name__icontains=search) |
                Q(patient_phone__icontains=search)
            )

        return queryset

    # Create appointment
    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                appointment = serializer.save()

        except IntegrityError:
            return Response(
                {
                    "error": "This appointment slot is already booked."
                },
                status=status.HTTP_409_CONFLICT
            )

        response_serializer = self.get_serializer(appointment)

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )

    # Get available appointment slots
    @action(
        detail=False,
        methods=["get"],
        url_path="available-slots"
    )
    def available_slots(self, request):

        query_serializer = AvailableSlotQuerySerializer(
            data=request.query_params
        )

        query_serializer.is_valid(raise_exception=True)

        doctor = query_serializer.validated_data["doctor"]
        date = query_serializer.validated_data["date"]

        # Reject Sunday bookings
        if date.weekday() == 6:

            doctor_name = Appointment.Doctor(doctor).label

            return Response(
                {
                    "success": False,
                    "status": 400,
                    "error": {
                        "code": "CLINIC_CLOSED",
                        "message": (
                            f"Appointment booking is not available for "
                            f"{doctor_name} on Sundays. "
                            "The clinic is open Monday to Saturday, "
                            "9:00 AM to 5:00 PM."
                        )
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Clinic working hours: 9 AM to 5 PM
        opening_time = time(9, 0)
        closing_time = time(17, 0)

        # Each appointment is 30 minutes
        duration = timedelta(minutes=30)

        # Only booked appointments occupy a slot
        booked_appointments = Appointment.objects.filter(
            doctor=doctor,
            date=date,
            status=Appointment.Status.BOOKED
        ).values_list("time", flat=True)

        booked_times = set(booked_appointments)

        available_times = []

        current = datetime.combine(date, opening_time)
        closing = datetime.combine(date, closing_time)

        while current + duration <= closing:

            slot_time = current.time()

            if slot_time not in booked_times:
                available_times.append(slot_time)

            current += duration

        response_data = {
            "doctor": doctor,
            "doctor_display": Appointment.Doctor(doctor).label,
            "date": date,
            "times": available_times
        }

        response_serializer = AvailableSlotSerializer(
            data=response_data
        )

        response_serializer.is_valid(raise_exception=True)

        return Response(response_serializer.data)
