from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

class CsrfSessionAuthentication(SessionAuthentication):
    def authenticate(self, request):
        # SessionAuthentication normally skips CSRF for anonymous users. Guest carts
        # and checkout also mutate session-owned state, so enforce it for everyone.
        self.enforce_csrf(request)
        return super().authenticate(request)

class AuthThrottle(AnonRateThrottle):
    scope = "auth"
    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}

def safe_exception_handler(exc, context):
    from rest_framework.views import exception_handler
    response = exception_handler(exc, context)
    if response is not None: return response
    return Response({"detail": "The studio could not complete this request. Please try again."}, status=500)
