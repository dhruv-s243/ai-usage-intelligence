import io
import csv
from datetime import datetime
from typing import Dict, Any, List, Optional
import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from app.database import get_database
from app.services.analytics_engine import AnalyticsEngine

class ReportGenerator:
    @classmethod
    async def generate_csv_report(
        cls,
        user_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> str:
        records = await AnalyticsEngine.get_user_records(user_id, start_date, end_date)
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Header
        writer.writerow([
            "Record ID", "Timestamp", "Provider", "Model", "Project",
            "Session ID", "Input Tokens", "Output Tokens", "Cached Tokens",
            "Total Tokens", "Calculated Cost (USD)", "Data Source", "Authenticity"
        ])
        
        for r in records:
            writer.writerow([
                str(r.get("_id", "")),
                r.get("timestamp", "").isoformat() if isinstance(r.get("timestamp"), datetime) else str(r.get("timestamp", "")),
                r.get("provider_id", ""),
                r.get("model_id", ""),
                r.get("project_id", "Unassigned"),
                r.get("session_id", ""),
                r.get("input_tokens", 0),
                r.get("output_tokens", 0),
                r.get("cached_input_tokens", 0),
                r.get("total_tokens", 0),
                r.get("calculated_cost", 0.0),
                r.get("data_source", "MANUAL"),
                r.get("authenticity", "ACTUAL")
            ])
            
        return output.getvalue()

    @classmethod
    async def generate_excel_report(
        cls,
        user_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> bytes:
        records = await AnalyticsEngine.get_user_records(user_id, start_date, end_date)
        summary = await AnalyticsEngine.get_dashboard_summary(user_id)
        daily = await AnalyticsEngine.get_usage_timeline(user_id, "day", start_date, end_date)
        providers_breakdown = await AnalyticsEngine.get_breakdown(user_id, "provider", start_date, end_date)
        
        wb = Workbook()
        
        # 1. Summary Sheet
        ws_sum = wb.active
        ws_sum.title = "Executive Summary"
        ws_sum.append(["AI Usage Intelligence - Executive Summary Report"])
        ws_sum.append([f"Generated at: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}"])
        ws_sum.append([])
        
        headers_style = Font(bold=True, color="FFFFFF")
        header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
        
        metrics = [
            ("Total AI Tools Connected", summary.get("total_tools_connected", 0)),
            ("Total Tokens Consumed", f"{summary.get('total_tokens', 0):,}"),
            ("Total Input Tokens", f"{summary.get('total_input_tokens', 0):,}"),
            ("Total Output Tokens", f"{summary.get('total_output_tokens', 0):,}"),
            ("Total Cached Tokens", f"{summary.get('total_cached_tokens', 0):,}"),
            ("Total Estimated Spending (USD)", f"${summary.get('total_estimated_spending', 0.0):.4f}"),
            ("Total AI Sessions", summary.get("total_ai_sessions", 0)),
            ("Average Tokens per Session", f"{summary.get('average_tokens_per_session', 0):,}"),
            ("Most Used AI Assistant", summary.get("most_used_assistant", "N/A")),
            ("Most Used AI Model", summary.get("most_used_model", "N/A"))
        ]
        
        ws_sum.append(["Metric", "Value"])
        ws_sum.cell(row=4, column=1).font = headers_style
        ws_sum.cell(row=4, column=1).fill = header_fill
        ws_sum.cell(row=4, column=2).font = headers_style
        ws_sum.cell(row=4, column=2).fill = header_fill
        
        for m, v in metrics:
            ws_sum.append([m, v])
            
        # 2. Daily Trends Sheet
        ws_daily = wb.create_sheet(title="Daily Consumption")
        ws_daily.append(["Date", "Total Tokens", "Input Tokens", "Output Tokens", "Cached Tokens", "Cost (USD)", "Requests"])
        for col in range(1, 8):
            cell = ws_daily.cell(row=1, column=col)
            cell.font = headers_style
            cell.fill = header_fill
            
        for d in daily:
            ws_daily.append([
                d.get("period"),
                d.get("total_tokens", 0),
                d.get("input_tokens", 0),
                d.get("output_tokens", 0),
                d.get("cached_input_tokens", 0),
                d.get("calculated_cost", 0.0),
                d.get("request_count", 0)
            ])
            
        # 3. Provider Breakdown Sheet
        ws_prov = wb.create_sheet(title="Provider Breakdown")
        ws_prov.append(["Provider", "Total Tokens", "Input Tokens", "Output Tokens", "Cost (USD)", "Requests"])
        for col in range(1, 6):
            cell = ws_prov.cell(row=1, column=col)
            cell.font = headers_style
            cell.fill = header_fill
            
        for p in providers_breakdown:
            ws_prov.append([
                p.get("name"),
                p.get("total_tokens", 0),
                p.get("input_tokens", 0),
                p.get("output_tokens", 0),
                p.get("calculated_cost", 0.0),
                p.get("request_count", 0)
            ])
            
        output = io.BytesIO()
        wb.save(output)
        return output.getvalue()

    @classmethod
    async def generate_pdf_report(
        cls,
        user_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> bytes:
        summary = await AnalyticsEngine.get_dashboard_summary(user_id)
        providers_breakdown = await AnalyticsEngine.get_breakdown(user_id, "provider", start_date, end_date)
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
        elements = []
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontSize=22,
            textColor=colors.HexColor("#1E3A8A"),
            spaceAfter=14
        )
        subtitle_style = ParagraphStyle(
            'DocSubtitle',
            parent=styles['Normal'],
            fontSize=10,
            textColor=colors.HexColor("#4B5563"),
            spaceAfter=20
        )
        
        elements.append(Paragraph("AI Usage Intelligence - Analytics Report", title_style))
        elements.append(Paragraph(f"Generated on {datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')} | Scope: All Tracked Providers", subtitle_style))
        elements.append(Spacer(1, 12))
        
        # Summary Table
        summary_data = [
            ["Metric", "Value"],
            ["Total AI Tools Connected", str(summary.get("total_tools_connected", 0))],
            ["Total Tokens Consumed", f"{summary.get('total_tokens', 0):,}"],
            ["Total Estimated Cost", f"${summary.get('total_estimated_spending', 0.0):.4f}"],
            ["Input / Output Tokens", f"{summary.get('total_input_tokens', 0):,} / {summary.get('total_output_tokens', 0):,}"],
            ["Cached Tokens", f"{summary.get('total_cached_tokens', 0):,}"],
            ["Total AI Sessions", str(summary.get("total_ai_sessions", 0))],
            ["Average Tokens / Session", f"{summary.get('average_tokens_per_session', 0):,}"],
            ["Most Active Assistant", str(summary.get("most_used_assistant", "N/A"))],
            ["Most Active Model", str(summary.get("most_used_model", "N/A"))]
        ]
        
        t_summary = Table(summary_data, colWidths=[250, 250])
        t_summary.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#F9FAFB"), colors.white])
        ]))
        elements.append(t_summary)
        elements.append(Spacer(1, 24))
        
        # Provider Breakdown Table
        elements.append(Paragraph("Provider Breakdown", styles['Heading2']))
        prov_data = [["Provider", "Tokens", "Cost (USD)", "Requests"]]
        for p in providers_breakdown:
            prov_data.append([
                str(p.get("name")),
                f"{p.get('total_tokens', 0):,}",
                f"${p.get('calculated_cost', 0.0):.4f}",
                str(p.get("request_count", 0))
            ])
            
        t_prov = Table(prov_data, colWidths=[160, 140, 100, 100])
        t_prov.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#374151")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
        ]))
        elements.append(t_prov)
        
        doc.build(elements)
        return buffer.getvalue()
