import pytest
import asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.database import get_database, connect_to_mongo, close_mongo_connection
from app.utils.seed_data import seed_initial_database

@pytest.fixture(scope="module")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.mark.asyncio
async def test_health_check_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"

@pytest.mark.asyncio
async def test_full_api_flow():
    await connect_to_mongo()
    await seed_initial_database()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Login with seeded admin
        login_res = await ac.post("/api/auth/login", json={
            "username_or_email": "admin",
            "password": "admin123"
        })
        assert login_res.status_code == 200, login_res.text
        token_data = login_res.json()
        token = token_data["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # 2. Get Me
        me_res = await ac.get("/api/auth/me", headers=headers)
        assert me_res.status_code == 200
        assert me_res.json()["username"] == "admin"
        
        # 3. Dashboard summary
        dash_res = await ac.get("/api/dashboard/summary", headers=headers)
        assert dash_res.status_code == 200
        summary = dash_res.json()
        assert summary["total_tools_connected"] >= 6
        assert summary["total_tokens"] > 0
        
        # 4. Providers list
        prov_res = await ac.get("/api/providers", headers=headers)
        assert prov_res.status_code == 200
        providers = prov_res.json()
        assert len(providers) >= 6
        
        # 5. Token analytics
        tok_res = await ac.get("/api/analytics/tokens", headers=headers)
        assert tok_res.status_code == 200
        assert tok_res.json()["summary"]["total_tokens"] > 0
        
        # 6. Cost summary
        cost_res = await ac.get("/api/cost/summary", headers=headers)
        assert cost_res.status_code == 200
        assert "total_estimated_cost" in cost_res.json()
        
        # 7. Comparison matrix
        comp_res = await ac.get("/api/comparison", headers=headers)
        assert comp_res.status_code == 200
        assert "comparison_matrix" in comp_res.json()
        
        # 8. Projects list
        proj_res = await ac.get("/api/projects", headers=headers)
        assert proj_res.status_code == 200
        assert len(proj_res.json()) >= 4
        
        # 9. Sessions list
        sess_res = await ac.get("/api/sessions", headers=headers)
        assert sess_res.status_code == 200
        assert len(sess_res.json()) > 0
        
        # 10. Pricing list
        pricing_res = await ac.get("/api/pricing", headers=headers)
        assert pricing_res.status_code == 200
        assert len(pricing_res.json()) >= 10
        
        # 11. Alerts list
        alerts_res = await ac.get("/api/alerts", headers=headers)
        assert alerts_res.status_code == 200
        
        # 12. CSV Export
        export_res = await ac.get("/api/reports/export?format=csv", headers=headers)
        assert export_res.status_code == 200
        assert "Record ID" in export_res.text
        
        # 13. Excel Export
        excel_res = await ac.get("/api/reports/export?format=excel", headers=headers)
        assert excel_res.status_code == 200
        assert len(excel_res.content) > 100
        
        # 14. PDF Export
        pdf_res = await ac.get("/api/reports/export?format=pdf", headers=headers)
        assert pdf_res.status_code == 200
        assert pdf_res.content.startswith(b"%PDF")
