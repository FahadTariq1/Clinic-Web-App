from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


class StaffTokenSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        data = super().validate(attrs)

        if not self.user.is_active or not self.user.is_staff:
            raise serializers.ValidationError(
                "Only active clinic staff members can log in."
            )

        return data


class StaffLoginView(TokenObtainPairView):
    serializer_class = StaffTokenSerializer