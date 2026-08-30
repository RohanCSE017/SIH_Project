from fpdf import FPDF

class PDF(FPDF):
    def header(self):
        self.set_font('Arial', 'B', 12)
        self.cell(0, 10, 'SANKALP: ML Model Evaluation Hub Code', 0, 1, 'C')

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.cell(0, 10, 'Page %s' % self.page_no(), 0, 0, 'C')

pdf = PDF()
pdf.add_page()
pdf.set_font('Courier', '', 9)

# Read the file
with open('frontend/src/pages/ModelAnalyticsHub.jsx', 'r', encoding='utf-8') as file:
    for line in file:
        # Replace characters that fpdf might not support natively in its basic font
        line = line.replace('\t', '    ')
        # Encode to latin-1 and ignore errors as fpdf expects latin-1 by default
        pdf.cell(0, 5, txt=line.encode('latin-1', 'replace').decode('latin-1').rstrip('\n'), ln=True)

pdf.output('SANKALP_ModelAnalyticsHub_Code.pdf')
