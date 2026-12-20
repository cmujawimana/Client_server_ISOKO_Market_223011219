from django.contrib import admin

from .models import Listing, Message, Profile

admin.site.register(Profile)
admin.site.register(Listing)
admin.site.register(Message)
