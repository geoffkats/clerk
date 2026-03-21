import sys
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.units import inch

def create_pdf(output_path):
    c = canvas.Canvas(output_path, pagesize=letter)
    width, height = letter
    c.setTitle('Kampala to Entebbe Travel Options')
    # Title
    c.setFont('Helvetica-Bold', 16)
    c.drawCentredString(width/2, height - inch, 'Nearest route Kampala → Entebbe Airport (EBB)')
    # Table header
    data = [
        ['Mode', 'Approx. travel time*', 'Approx. cost*', 'Recommended provider'],
        ['Private car / Taxi (drive via Entebbe‑Kampala Expressway)', '31‑38 min', 'US $5‑9 (≈ UGX 20 k‑35 k)', 'Local taxi apps – e.g., GotaxiUganda or Bolt (select “Standard” vehicle)'],
        ['Ride‑hailing (Uber / Bolt)', '30‑40 min', 'US $6‑12 (≈ UGX 25 k‑50 k) – depends on vehicle type', 'Uber / Bolt (choose “UberX” or “Bolt Economy”)'],
        ['Shuttle / airport‑transfer service', '35‑45 min', 'UGX 40 k‑70 k (≈ US $10‑15)', 'Book via Entebbe Airport Express or similar local operator'],
        ['Public bus (“Airport Express” line)', '45‑60 min', 'UGX 5 k‑8 k (≈ US $1‑2)', 'Cheapest option – good if you have light luggage and don’t mind a longer ride'],
        ['Motor‑bike (Boda‑Boda) – not recommended for airport travel due to luggage & safety.', '20‑30 min', 'UGX 3 k‑5 k (≈ US $0.5‑0.8)', '']
    ]
    # Draw table using simple text layout
    y = height - 1.5*inch
    c.setFont('Helvetica-Bold', 10)
    col_widths = [2.5*inch, 1.2*inch, 2*inch, 2.3*inch]
    for i, row in enumerate(data):
        x = inch/2
        for j, cell in enumerate(row):
            c.drawString(x, y, str(cell))
            x += col_widths[j]
        y -= 0.3*inch
        if y < inch:
            c.showPage()
            y = height - inch
    c.save()

if __name__ == '__main__':
    if len(sys.argv) != 2:
        print('Usage: python generate_pdf.py output.pdf')
    else:
        create_pdf(sys.argv[1])
