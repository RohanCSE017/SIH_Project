import os
from fpdf import FPDF

class PDF(FPDF):
    def header(self):
        self.set_font('Arial', 'B', 12)
        self.cell(0, 10, 'SANKALP Source Code', 0, 1, 'C')
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.cell(0, 10, 'Page ' + str(self.page_no()), 0, 0, 'C')

def create_pdf(files, output_filename):
    pdf = PDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    pdf.set_font('Courier', '', 9)

    for file_path in files:
        if not os.path.exists(file_path):
            continue
        pdf.set_font('Arial', 'B', 11)
        pdf.cell(0, 10, f"File: {file_path}", 0, 1, 'L')
        pdf.ln(2)
        
        pdf.set_font('Courier', '', 8)
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
                # replace invalid characters
                content = content.encode('latin-1', 'replace').decode('latin-1')
                pdf.multi_cell(0, 4, content)
        except Exception as e:
            pdf.multi_cell(0, 4, f"Error reading file: {e}")
            
        pdf.ln(10)
        pdf.add_page()

    pdf.output(output_filename)
    print(f"PDF successfully created: {output_filename}")

files_to_include = [
    r'frontend\src\App.jsx',
    r'frontend\src\index.css',
    r'frontend\src\main.jsx',
    r'backend\main.py',
    r'ml_pipeline\train_model.py',
    r'scripts\generate_dataset.py',
    r'streamlit_app\app.py'
]

create_pdf(files_to_include, 'SANKALP_Source_Code_Updated.pdf')
