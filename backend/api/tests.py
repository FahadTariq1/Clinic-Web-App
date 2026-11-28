
from datetime import timedelta

from django.urls import reverse
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from .models import Appointment


class AppointmentBookingTests(APITestCase):

    def setUp(self):
        self.url = reverse("appointment-list")

        # Get the next working day
        self.tomorrow = timezone.localdate() + timedelta(days=1)

        while self.tomorrow.weekday() == 6:
            self.tomorrow += timedelta(days=1)

        self.appointment_data = {
            "patient_name": "John Doe",
            "patient_phone": "03001234567",
            "patient_email": "john@example.com",
            "doctor": "dr_ali",
            "date": self.tomorrow.isoformat(),
            "time": "10:00",
            "reason": "General checkup",
        }

    def create_appointment(self, data=None):
        return self.client.post(
            self.url,
            data or self.appointment_data,
            format="json"
        )

    # Test 1: Successful appointment booking
    def test_successful_booking(self):

        response = self.create_appointment()

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(Appointment.objects.count(), 1)

    # Test 2: Prevent double booking
    def test_double_booking_same_doctor_and_time(self):

        first_response = self.create_appointment()

        self.assertEqual(
            first_response.status_code,
            status.HTTP_201_CREATED
        )

        second_data = {
            **self.appointment_data,
            "patient_name": "Jane Doe",
            "patient_phone": "03009876543",
            "patient_email": "jane@example.com",
        }

        second_response = self.create_appointment(second_data)

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        self.assertEqual(Appointment.objects.count(), 1)

    # Test 3: Same time with a different doctor is allowed
    def test_same_time_different_doctor_allowed(self):

        self.create_appointment()

        second_data = {
            **self.appointment_data,
            "doctor": "dr_sara",
        }

        response = self.create_appointment(second_data)

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(Appointment.objects.count(), 2)

    # Test 4: Prevent booking on a past date
    def test_past_date_booking_rejected(self):

        past_date = timezone.localdate() - timedelta(days=1)

        while past_date.weekday() == 6:
            past_date -= timedelta(days=1)

        data = {
            **self.appointment_data,
            "date": past_date.isoformat(),
        }

        response = self.create_appointment(data)

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        self.assertIn("date", response.data)

        self.assertEqual(Appointment.objects.count(), 0)

    # Test 5: Prevent booking an earlier time today
    def test_past_time_booking_today_rejected(self):

        now = timezone.localtime()

        # Select a time safely in the past
        past_time = (now - timedelta(hours=2)).strftime("%H:%M")

        data = {
            **self.appointment_data,
            "date": timezone.localdate().isoformat(),
            "time": past_time,
        }

        response = self.create_appointment(data)

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        self.assertIn("time", response.data)

        self.assertEqual(Appointment.objects.count(), 0)

    # Test 6: Cancelled slot can be booked again
    def test_cancelled_slot_can_be_rebooked(self):

        first_response = self.create_appointment()

        appointment_id = first_response.data["id"]

        cancel_response = self.client.patch(
            reverse(
                "appointment-detail",
                kwargs={"pk": appointment_id}
            ),
            {"status": "cancelled"},
            format="json"
        )

        self.assertEqual(
            cancel_response.status_code,
            status.HTTP_200_OK
        )

        second_data = {
            **self.appointment_data,
            "patient_name": "Jane Doe",
            "patient_phone": "03009876543",
            "patient_email": "jane@example.com",
        }

        response = self.create_appointment(second_data)

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(Appointment.objects.count(), 2)
