import re
import os
import zlib
import base64
import urllib.request

md_file = "JURY_AI_Project_Book_COMPLETE.md"

with open(md_file, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Replace ASCII art for Fig 5.1 with Mermaid
fig_5_1_ascii = """┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (React.js + TypeScript)          │
│                           Port: 3000                            │
│  ┌──────────────┬───────────────┬──────────────┬──────────────┐ │
│  │ User Portal  │ Lawyer Portal │ Admin Panel  │ Auth System  │ │
│  │ • AI Chat    │ • Profile     │ • User Mgmt  │ • Lawyer     │ │
│  │ • Contract   │ • Availability│ • Lawyer     │ • Register   │ │
│  │   Review     │ • Consults    │   Verify     │ • JWT Auth   │ │
│  │ • Templates  │               │ • Templates  │ • RBAC       │ │
│  │ • Lawyer Net │               │ • Analytics  │              │ │
│  └──────────────┴───────────────┴──────────────┴──────────────┘ │
└───────────────────────────┬─────────────────────────────────────┘
                            │
            ┌───────────────┼───────────────┐
            ▼               ▼               ▼
┌─────────────────┐ ┌──────────────┐ ┌──────────────────────┐
│  EXPRESS.js     │ │  CHATBOT     │ │  CONTRACT REVIEW     │
│  BACKEND        │ │  BACKEND     │ │  BACKEND             │
│  Port: 5000     │ │  Port: 8000  │ │  Port: 8001          │
│                 │ │              │ │                      │
│ • Auth Routes   │ │ • RAG Query  │ │ • Document Parser    │
│ • Admin Routes  │ │ • Vector     │ │ • ML Classifier      │
│ • Template CRUD │ │   Search     │ │   (Legal-BERT /      │
│ • Lawyer Routes │ │ • LLM Chain  │ │    sklearn)          │
│ • Chat Routes   │ │ • Model      │ │ • Indian Law Rules   │
│ • Rate Limiting │ │   Caching    │ │   (20+ validators)   │
│ • CSRF Guard    │ │ • Analytics  │ │ • Review Engine      │
│ • Helmet/CORS   │ │              │ │ • Prometheus Metrics │
└────────┬────────┘ └──────┬───────┘ └──────────┬───────────┘
         │                 │                     │
         ▼                 ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                       DATA LAYER                                │
│  ┌───────────────────┐  ┌──────────────────────────────────┐   │
│  │   MongoDB Atlas   │  │   Pinecone Vector DB             │   │
│  │   • Users         │  │   • 768-dim embeddings           │   │
│  │   • Lawyers       │  │   • Cosine similarity            │   │
│  │   • Templates     │  │   • Sub-100ms queries            │   │
│  │   • Chats         │  │   • Legal document chunks        │   │
│  │   • Documents     │  └──────────────────────────────────┘   │
│  │   • Legal Queries │                                         │
│  │   • Analytics     │  ┌──────────────────────────────────┐   │
│  └───────────────────┘  │   External AI Services           │   │
│                         │   • Google Gemini API             │   │
│                         │   • Groq API (LLaMA 3.3 70B)     │   │
│                         │   • HuggingFace Models            │   │
│                         └──────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘"""

fig_5_1_mermaid = """```mermaid
graph TD
    subgraph Client Layer [CLIENT LAYER - React.js + TypeScript]
        direction LR
        UP[User Portal<br>• AI Chat<br>• Contract Review<br>• Templates<br>• Lawyer Net]
        LP[Lawyer Portal<br>• Profile<br>• Availability<br>• Consults]
        AP[Admin Panel<br>• User Mgmt<br>• Verification<br>• Templates<br>• Analytics]
        AS[Auth System<br>• Login/Register<br>• JWT Auth<br>• RBAC]
    end

    subgraph Backend Layer [BACKEND SERVICES]
        direction LR
        EB[Express.js Backend<br>API Gateway<br>Port: 5000]
        CB[Chatbot Backend<br>FastAPI AI Service<br>Port: 8000]
        CR[Contract Review<br>FastAPI ML Service<br>Port: 8001]
    end

    subgraph Data Layer [DATA LAYER]
        direction LR
        MDB[(MongoDB Atlas<br>Users, Templates, Chats)]
        PIN[(Pinecone Vector DB<br>Embeddings, Chunks)]
        EXT((External AI Services<br>Gemini, Groq, HuggingFace))
    end

    Client Layer --> EB
    Client Layer --> CB
    Client Layer --> CR

    EB --> MDB
    CB --> PIN
    CB --> EXT
    CB --> MDB
    CR --> MDB
```"""

# 2. Replace ASCII art for Fig 7.1 with Mermaid
fig_7_1_ascii = """User visits JURY-AI Platform
        │
        ▼
┌─── Authentication ───┐
│  Register / Login     │
│  JWT Token Issued     │
│  Role Determined      │
└───────┬──────────────┘
        │
        ▼
┌─── Role-Based Routing ──────────────────────────────────┐
│                                                          │
│  USER                 LAWYER              ADMIN          │
│  ├─ AI Legal Chat     ├─ Profile Mgmt    ├─ User Mgmt  │
│  ├─ Contract Review   ├─ Availability    ├─ Lawyer      │
│  ├─ Templates         ├─ Consultations   │  Verification│
│  ├─ Lawyer Network    └─ Analytics       ├─ Templates   │
│  └─ Query History                        └─ Analytics   │
└──────────────────────────────────────────────────────────┘"""

fig_7_1_mermaid = """```mermaid
flowchart TD
    Visit[User visits JURY-AI Platform] --> Auth[Authentication<br>Register / Login<br>JWT Token Issued<br>Role Determined]
    Auth --> Route{Role-Based Routing}
    Route -->|USER| User[AI Legal Chat<br>Contract Review<br>Templates<br>Lawyer Network<br>Query History]
    Route -->|LAWYER| Lawyer[Profile Mgmt<br>Availability<br>Consultations<br>Analytics]
    Route -->|ADMIN| Admin[User Mgmt<br>Lawyer Verification<br>Templates<br>Analytics]
```"""

# Find and replace using regex to handle potential whitespace variations
import re

# We will just use the literal string replace first, if that fails we use regex
content = content.replace(fig_5_1_ascii, fig_5_1_mermaid)
content = content.replace(fig_7_1_ascii, fig_7_1_mermaid)

if fig_5_1_mermaid not in content:
    # ASCII might have different formatting due to encoding
    # Let's search for "CLIENT LAYER" and "DATA LAYER" block
    content = re.sub(r'┌──+┐\s*│\s*CLIENT LAYER.*?└──+┘', fig_5_1_mermaid, content, flags=re.DOTALL)
    
if fig_7_1_mermaid not in content:
    content = re.sub(r'User visits JURY-AI Platform.*?└──+┘', fig_7_1_mermaid, content, flags=re.DOTALL)


os.makedirs("diagrams", exist_ok=True)

# Find all mermaid blocks
mermaid_blocks = re.findall(r'```mermaid\n(.*?)\n```', content, re.DOTALL)
print(f"Found {len(mermaid_blocks)} Mermaid diagrams.")

def kroki_encode(data):
    compressed = zlib.compress(data.encode('utf-8'), 9)
    encoded = base64.urlsafe_b64encode(compressed).decode('ascii')
    return encoded

for i, code in enumerate(mermaid_blocks):
    # Try to find a title preceding it
    title = f"Diagram_{i+1}"
    
    # Simple regex to find the Fig name just before the diagram
    # e.g. **Fig 6.1: Use Case Diagram**
    lines = content.split('\n')
    for idx, line in enumerate(lines):
        if '```mermaid' in line and lines[idx+1].strip() == code.split('\n')[0].strip():
            # Look up a few lines for the title
            for offset in range(1, 4):
                if idx - offset >= 0 and 'Fig' in lines[idx - offset]:
                    match = re.search(r'Fig\s*([\d\.]+)\s*[:\-]\s*(.*?)\*\*', lines[idx - offset])
                    if match:
                        title = f"Fig_{match.group(1).replace('.', '_')}_{match.group(2).strip().replace(' ', '_')}"
                        title = re.sub(r'[^A-Za-z0-9_]', '', title)
                    break
            break

    filename = f"{title}.png"
    filepath = os.path.join("diagrams", filename)
    
    # Get image from Kroki
    encoded = kroki_encode(code)
    url = f"https://kroki.io/mermaid/png/{encoded}"
    
    print(f"Downloading {filename}...")
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            img_data = response.read()
            with open(filepath, "wb") as f:
                f.write(img_data)
        
        # Replace the code block in markdown
        block_to_replace = f"```mermaid\n{code}\n```"
        replacement = f"![{title}](diagrams/{filename})"
        content = content.replace(block_to_replace, replacement)
    except Exception as e:
        print(f"Failed to generate {filename}: {e}")

with open("JURY_AI_Project_Book_COMPLETE_Images.md", "w", encoding="utf-8") as f:
    f.write(content)

print("Done! Saved as JURY_AI_Project_Book_COMPLETE_Images.md")
