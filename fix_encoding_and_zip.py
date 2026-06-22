import zipfile
import os
import shutil

md_file = 'JURY_AI_Project_Book_COMPLETE_Images.md'
final_md_file = 'JURY_AI_Project_Book_Final.md'

with open(md_file, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read()

# Fix common encoding artifacts
content = content.replace('â€”', '—')
content = content.replace('â€œ', '“')
content = content.replace('â€', '”')
content = content.replace('â€™', '’')

with open(final_md_file, 'w', encoding='utf-8') as f:
    f.write(content)

# Create zip file
zip_name = 'JURY_AI_Project_Book_Final.zip'
with zipfile.ZipFile(zip_name, 'w', zipfile.ZIP_DEFLATED) as zipf:
    zipf.write(final_md_file)
    if os.path.exists('diagrams'):
        for root, dirs, files in os.walk('diagrams'):
            for file in files:
                zipf.write(os.path.join(root, file))

print(f"Successfully created {zip_name}!")
