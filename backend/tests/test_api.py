"""Comprehensive integration tests for the HomeMaade Flask API."""

from __future__ import annotations

import unittest
from datetime import date, timedelta
from decimal import Decimal

from app import create_app
from app.models import Service, User, db


class HomeMaadeApiTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app("testing")
        self.client = self.app.test_client()

        with self.app.app_context():
            db.create_all()

            admin = User(
                name="Nithya Balasubramanian",
                email="admin@homemaade.example",
                phone="+91 98400 10000",
                address="Adyar, Chennai",
                role="admin",
            )
            admin.set_password("AdminPass@2026")
            db.session.add(admin)

            s1 = Service(
                service_name="Room Cleaning",
                category="cleaning",
                description="Full bedroom and living room sweeping, dusting, and mopping.",
                base_price=Decimal("450.00"),
                is_active=True,
            )
            s2 = Service(
                service_name="Elderly Companionship",
                category="elderly",
                description="Calm companionship and light household support for older adults.",
                base_price=Decimal("400.00"),
                is_active=True,
            )
            s3 = Service(
                service_name="Paused Service",
                category="cooking",
                description="Temporarily inactive cooking service for testing guards.",
                base_price=Decimal("500.00"),
                is_active=False,
            )
            db.session.add_all([s1, s2, s3])
            db.session.commit()

            self.active_service_id = s1.id
            self.elderly_service_id = s2.id
            self.inactive_service_id = s3.id

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def _register(self, name="Divya Krishnan", email="divya@example.com", phone="+91 98450 22148", password="Password123"):
        resp = self.client.post(
            "/api/auth/register",
            json={
                "name": name,
                "email": email,
                "phone": phone,
                "address": "Flat 302, Adyar, Chennai 600020",
                "password": password,
            },
        )
        return resp

    def _login(self, email, password):
        return self.client.post("/api/auth/login", json={"email": email, "password": password})

    def _logout(self, csrf):
        return self.client.post("/api/auth/logout", headers={"X-CSRFToken": csrf})

    def test_health_and_public_services(self):
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertTrue(health.get_json()["ok"])

        svcs = self.client.get("/api/services")
        self.assertEqual(svcs.status_code, 200)
        data = svcs.get_json()["data"]["services"]
        # Inactive service must be hidden from public view
        self.assertEqual(len(data), 2)
        self.assertEqual(self.client.get(f"/api/services/{self.inactive_service_id}").status_code, 404)

    def test_auth_csrf_and_profile_flow(self):
        # Unauthenticated /me returns 401
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

        reg = self._register()
        self.assertEqual(reg.status_code, 201)
        body = reg.get_json()
        csrf = body["data"]["csrf_token"]
        self.assertNotIn("password_hash", body["data"]["user"])
        self.assertEqual(body["data"]["user"]["role"], "customer")

        # Duplicate email rejected with 409
        self.assertEqual(self._register().status_code, 409)

        # Missing CSRF token on mutating request returns 403
        no_csrf = self.client.put("/api/profile", json={"name": "Blocked"})
        self.assertEqual(no_csrf.status_code, 403)

        # Valid CSRF updates profile
        upd = self.client.put(
            "/api/profile",
            json={"name": "Divya K", "address": "No. 18, Thiruvanmiyur, Chennai 600041"},
            headers={"X-CSRFToken": csrf},
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.get_json()["data"]["user"]["name"], "Divya K")

        # Logout clears session
        self.assertEqual(self._logout(csrf).status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

    def test_booking_validation_isolation_and_cancel(self):
        # Customer 1 registers & creates booking
        reg1 = self._register(email="divya@example.com")
        csrf1 = reg1.get_json()["data"]["csrf_token"]

        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        yesterday = (date.today() - timedelta(days=1)).isoformat()

        # Past date rejected
        bad_date = self.client.post(
            "/api/bookings",
            json={
                "service_id": self.active_service_id,
                "service_date": yesterday,
                "preferred_time": "10:00",
                "duration": 2,
                "address": "Flat 302, Adyar, Chennai 600020",
            },
            headers={"X-CSRFToken": csrf1},
        )
        self.assertEqual(bad_date.status_code, 400)

        # Inactive service rejected
        bad_svc = self.client.post(
            "/api/bookings",
            json={
                "service_id": self.inactive_service_id,
                "service_date": tomorrow,
                "preferred_time": "10:00",
                "duration": 2,
                "address": "Flat 302, Adyar, Chennai 600020",
            },
            headers={"X-CSRFToken": csrf1},
        )
        self.assertEqual(bad_svc.status_code, 400)

        # Invalid duration rejected
        bad_dur = self.client.post(
            "/api/bookings",
            json={
                "service_id": self.active_service_id,
                "service_date": tomorrow,
                "preferred_time": "10:00",
                "duration": 20,
                "address": "Flat 302, Adyar, Chennai 600020",
            },
            headers={"X-CSRFToken": csrf1},
        )
        self.assertEqual(bad_dur.status_code, 400)

        # Valid booking succeeds
        created = self.client.post(
            "/api/bookings",
            json={
                "service_id": self.active_service_id,
                "service_date": tomorrow,
                "preferred_time": "10:00",
                "duration": 3,
                "address": "Flat 302, Adyar, Chennai 600020",
                "special_instructions": "Please bring gentle floor cleaner.",
            },
            headers={"X-CSRFToken": csrf1},
        )
        self.assertEqual(created.status_code, 201)
        booking_id = created.get_json()["data"]["booking"]["id"]
        self.assertEqual(created.get_json()["data"]["booking"]["status"], "Pending")
        self.assertEqual(created.get_json()["data"]["booking"]["estimated_total"], 1350.0)

        # Customer dashboard reflects counts
        dash = self.client.get("/api/dashboard/customer")
        self.assertEqual(dash.status_code, 200)
        self.assertEqual(dash.get_json()["data"]["total_bookings"], 1)
        self.assertEqual(dash.get_json()["data"]["pending_bookings"], 1)

        # Customer cannot access admin endpoints
        self.assertEqual(self.client.get("/api/admin/bookings").status_code, 403)
        self.assertEqual(self.client.get("/api/dashboard/admin").status_code, 403)

        # Customer 2 cannot view or cancel Customer 1's booking
        self._logout(csrf1)
        reg2 = self._register(name="Aravind S", email="aravind@example.com", phone="+91 98201 55412")
        csrf2 = reg2.get_json()["data"]["csrf_token"]
        self.assertEqual(self.client.get(f"/api/bookings/{booking_id}").status_code, 403)
        self.assertEqual(
            self.client.put(f"/api/bookings/{booking_id}/cancel", headers={"X-CSRFToken": csrf2}).status_code,
            403,
        )
        self.assertEqual(len(self.client.get("/api/bookings").get_json()["data"]["bookings"]), 0)

        # Customer 1 cancels own booking
        self._logout(csrf2)
        login1 = self._login("divya@example.com", "Password123")
        csrf1b = login1.get_json()["data"]["csrf_token"]
        cancelled = self.client.put(f"/api/bookings/{booking_id}/cancel", headers={"X-CSRFToken": csrf1b})
        self.assertEqual(cancelled.status_code, 200)
        self.assertEqual(cancelled.get_json()["data"]["booking"]["status"], "Cancelled")

    def test_admin_service_and_booking_status_transitions(self):
        # Customer creates booking
        reg = self._register(email="senthil@example.com")
        csrf_c = reg.get_json()["data"]["csrf_token"]
        tomorrow = (date.today() + timedelta(days=2)).isoformat()
        created = self.client.post(
            "/api/bookings",
            json={
                "service_id": self.elderly_service_id,
                "service_date": tomorrow,
                "preferred_time": "09:30",
                "duration": 2,
                "address": "Anna Nagar, Madurai 625020",
            },
            headers={"X-CSRFToken": csrf_c},
        )
        booking_id = created.get_json()["data"]["booking"]["id"]
        self._logout(csrf_c)

        # Login as Admin
        admin_login = self._login("admin@homemaade.example", "AdminPass@2026")
        self.assertEqual(admin_login.status_code, 200)
        csrf_a = admin_login.get_json()["data"]["csrf_token"]

        # Admin creates, updates, and deactivates a service
        new_svc = self.client.post(
            "/api/admin/services",
            json={
                "service_name": "Balcony Cleaning",
                "category": "cleaning",
                "description": "Sweeping and wiping balcony tiles and railings.",
                "base_price": 350,
            },
            headers={"X-CSRFToken": csrf_a},
        )
        self.assertEqual(new_svc.status_code, 201)
        svc_id = new_svc.get_json()["data"]["service"]["id"]

        upd_svc = self.client.put(
            f"/api/admin/services/{svc_id}",
            json={"base_price": 400},
            headers={"X-CSRFToken": csrf_a},
        )
        self.assertEqual(upd_svc.status_code, 200)
        self.assertEqual(upd_svc.get_json()["data"]["service"]["base_price"], 400.0)

        del_svc = self.client.delete(f"/api/admin/services/{svc_id}", headers={"X-CSRFToken": csrf_a})
        self.assertEqual(del_svc.status_code, 200)
        self.assertFalse(del_svc.get_json()["data"]["service"]["is_active"])

        # Invalid jump Pending -> Completed must be rejected
        bad_jump = self.client.put(
            f"/api/admin/bookings/{booking_id}/status",
            json={"status": "Completed"},
            headers={"X-CSRFToken": csrf_a},
        )
        self.assertEqual(bad_jump.status_code, 400)

        # Valid chain: Pending -> Confirmed -> In Progress -> Completed
        for next_st in ("Confirmed", "In Progress", "Completed"):
            res = self.client.put(
                f"/api/admin/bookings/{booking_id}/status",
                json={"status": next_st},
                headers={"X-CSRFToken": csrf_a},
            )
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.get_json()["data"]["booking"]["status"], next_st)

        # Terminal state Completed -> Cancelled must be rejected
        bad_final = self.client.put(
            f"/api/admin/bookings/{booking_id}/status",
            json={"status": "Cancelled"},
            headers={"X-CSRFToken": csrf_a},
        )
        self.assertEqual(bad_final.status_code, 400)

        # Admin dashboard counts
        adm_dash = self.client.get("/api/dashboard/admin")
        self.assertEqual(adm_dash.status_code, 200)
        stats = adm_dash.get_json()["data"]
        self.assertEqual(stats["total_customers"], 1)
        self.assertEqual(stats["total_bookings"], 1)
        self.assertEqual(stats["completed_bookings"], 1)


if __name__ == "__main__":
    unittest.main()

# Backend PR check #30

# Backend PR check #20
