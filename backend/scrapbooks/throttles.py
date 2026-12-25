from rest_framework.throttling import SimpleRateThrottle


# SimpleRateThrottle tracks request timestamps, enforcing limits, and calculating when another request is allowed.
class UnlockThrottle(SimpleRateThrottle):
    rate = "5/min"

    # override get_cache_key() to determine how attempts are grouped
    # ie: unlock:127.0.0.1:summer-trip might be at 5 attempts and blocked
    # but unlock:127.0.0.1:chicago is still at 2 attempts and not blocked
    def get_cache_key(self, request, view):
        if request.method != "POST":
            return None

        # request.META is a django dict with info abt the incoming http request like server and connection metadata
        ip = request.META["REMOTE_ADDR"]
        slug = view.kwargs["slug"]

        return f"unlock:{ip}:{slug}"
