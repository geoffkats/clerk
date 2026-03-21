import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import re

# Read the Excel file
df_all = pd.read_excel(r'C:\Users\User\Downloads\responses.xlsx', sheet_name=None)

# Extract emails from all sheets
all_emails = set()
email_columns = ['Email address', 'email', 'Email', 'Unnamed: 0']

for sheet_name, df in df_all.items():
    if df.empty:
        continue
    for col in df.columns:
        col_str = str(col) if col is not None else ""
        for email_col_pattern in email_columns:
            if email_col_pattern.lower() in col_str.lower():
                emails = df[col].dropna().astype(str)
                for email in emails:
                    matches = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', str(email))
                    all_emails.update(matches)
                break

# Also from Sheet10
if 'Sheet10' in df_all:
    emails = df_all['Sheet10'].iloc[:, 0].dropna().astype(str)
    for email in emails:
        matches = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', str(email))
        all_emails.update(matches)

# Create workbook
wb = Workbook()
ws = wb.active
ws.title = "May Code Camp Leads"

header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
header_font = Font(bold=True, color="FFFFFF", name="Arial")
cell_font = Font(name="Arial")
thin_border = Border(
    left=Side(style='thin'), right=Side(style='thin'),
    top=Side(style='thin'), bottom=Side(style='thin')
)

headers = ["#", "Email Address", "Source Sheet", "Notes"]
for col, header in enumerate(headers, 1):
    cell = ws.cell(row=1, column=col, value=header)
    cell.font = header_font
    cell.fill = header_fill
    cell.alignment = Alignment(horizontal='center')
    cell.border = thin_border

sorted_emails = sorted(all_emails)
for row, email in enumerate(sorted_emails, 2):
    source = ""
    for sheet_name, df in df_all.items():
        for col in df.columns:
            col_str = str(col) if col is not None else ""
            for email_col_pattern in email_columns:
                if email_col_pattern.lower() in col_str.lower():
                    if email in df[col].astype(str).values:
                        source = sheet_name
                        break
            if source:
                break
        if source:
            break
    
    ws.cell(row=row, column=1, value=row-1).border = thin_border
    ws.cell(row=row, column=2, value=email).border = thin_border
    ws.cell(row=row, column=3, value=source).border = thin_border
    ws.cell(row=row, column=4, value="").border = thin_border
    
    for col in range(1, 5):
        ws.cell(row=row, column=col).font = cell_font

ws.column_dimensions['A'].width = 8
ws.column_dimensions['B'].width = 50
ws.column_dimensions['C'].width = 25
ws.column_dimensions['D'].width = 30

wb.save(r'C:\Users\User\Downloads\May_Code_Camp_Email_List.xlsx')
print(f"Total unique emails extracted: {len(sorted_emails)}")
print("Email list saved!")
