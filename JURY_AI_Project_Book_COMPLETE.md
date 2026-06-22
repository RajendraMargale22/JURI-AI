# A Project Report On

# "JURY-AI: AI-Powered Legal Assistance and Lawyer Appointment System"

## SUBMITTED TO THE UNIVERSITY OF PUNE
### IN THE PARTIAL FULFILLMENT OF THE REQUIREMENTS FOR THE AWARD OF DEGREE

### of

## B.E (ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING)

---

### SUBMITTED BY

| Name | PRN No. |
|------|---------|
| ADITYA JARE | â€” |
| FAIZAL MISTRY | â€” |
| RAJENDRA MARGALE | â€” |
| SANIKA TIKOLE | â€” |

### UNDER THE GUIDANCE OF

**PROF. [Guide Name]**

### DEPARTMENT OF ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING

**PES's MODERN COLLEGE OF ENGINEERING, PUNE-5**
**UNIVERSITY OF PUNE**
**2025**

---

<div style="page-break-after: always;"></div>

## PES's MODERN COLLEGE OF ENGINEERING
### SHIVAJINAGAR, PUNE-5
### DEPARTMENT OF ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING

## CERTIFICATE

This is to certify that the project entitled

**"JURY-AI: AI-Powered Legal Assistance and Lawyer Appointment System"**

Submitted by

| Name | PRN No. |
|------|---------|
| ADITYA JARE | â€” |
| FAIZAL MISTRY | â€” |
| RAJENDRA MARGALE | â€” |
| SANIKA TIKOLE | â€” |

Is a record of Bonafide work carried out by them under the supervision and guidance of **Prof. [Guide Name]** and it is approved for the partial fulfillment of the requirement of Savitribai Phule Pune University, Pune for the award of the degree of Bachelor of Engineering (Artificial Intelligence and Machine Learning).

| | |
|---|---|
| **Prof. [Guide Name]** | **Prof. Dr. Mrs. S. D. Deshpande** |
| Project Guide | Head of the Department |
| | |
| Date: | Sign of External Examiner |
| Place: Pune | Dr. Mrs. K. R. â€” Principal |

---

<div style="page-break-after: always;"></div>

## STUDENT DETAILS

**Year:** 2024 â€“ 2025
**Project Group No.:** â€”
**Project Title:** JURY-AI: AI-Powered Legal Assistance and Lawyer Appointment System

### Group Details:

| Sr No | Roll No | Name of Student | Mobile No. | Email-Id | TE Result |
|-------|---------|-----------------|------------|----------|-----------|
| 1 | â€” | Aditya Jare | â€” | aditya_jare_aiml@moderncoe.edu.in | â€” |
| 2 | â€” | Faizal Mistry | â€” | faizal_mistry_aiml@moderncoe.edu.in | â€” |
| 3 | â€” | Rajendra Margale | â€” | rajendra_margale_aiml@moderncoe.edu.in | â€” |
| 4 | â€” | Sanika Tikole | â€” | sanika_tikole_aiml@moderncoe.edu.in | â€” |

**Name & Signature of Internal Guide:** Prof. [Guide Name]
**Mobile No:** â€”
**Email ID:** â€”

---

<div style="page-break-after: always;"></div>

## UNDERTAKING BY STUDENTS

We, the students of B.E. Artificial Intelligence and Machine Learning hereby assure that we will follow all the rules and regulations of SPPU related to the project work for the academic year 2024â€“2025. The Project entitled **JURY-AI: AI-Powered Legal Assistance and Lawyer Appointment System** will be fully designed and developed by us and no part of the project/full project will be designed and developed by any external entity or copied from some external resources. We are fully aware that copying or taking help of any external agency in the development of our project is totally unethical and illegal. The examiners have/University has full rights to initiate an action against us as per University norms if involved in unfair/illegal/unethical work.

| Sr. No. | Roll No | Name of Student | Signature |
|---------|---------|-----------------|-----------|
| 1 | â€” | Aditya Jare | |
| 2 | â€” | Faizal Mistry | |
| 3 | â€” | Rajendra Margale | |
| 4 | â€” | Sanika Tikole | |

---

<div style="page-break-after: always;"></div>

## ACKNOWLEDGEMENTS

We would like to take this opportunity to express our deep gratitude towards all those who helped in accomplishing this Project work. First, we would like to thank P.E.S.'s Modern College of Engineering for providing infrastructure to carry out this Project work. We would like to thank our Head of the AI & ML Department, Dr. Mrs. S.D. Deshpande for allowing us to carry out this Project work and for her constant motivation.

We would like to express deep gratitude towards our Guide, **Prof. [Guide Name]** for their valuable guidance, support, and useful comments. We would like to show our greatest appreciation to them. We would also like to thank all our faculty members for supporting us directly or indirectly. The guidance and support received from all the Professors is vital for the success of the work. We are grateful for their constant support and help.

We extend special thanks to the three practicing lawyers who annotated evaluation data for our AI model testing, and the 30 user-study participants who helped validate the platform. We are also grateful to the open-source communities â€” Hugging Face, LangChain, Pinecone, Groq, React, and FastAPI â€” for the tools that enabled our work.

Lastly, we would like to thank our friends and family for their support and encouragement throughout this project.

---

<div style="page-break-after: always;"></div>

## ABSTRACT

India faces a severe legal access crisis: 4.5 million pending cases, expensive consultations costing â‚¹3,000â€“â‚¹15,000 per session, and a lawyer-to-citizen ratio of 1:1,250. Most Indians cannot afford quality legal services for routine matters like contract review, tenant disputes, or employment rights. JURY-AI is a comprehensive AI-powered legal assistance platform designed to democratize access to legal services by leveraging cutting-edge artificial intelligence technologies.

The platform combines **Retrieval-Augmented Generation (RAG)** with a fine-tuned **Legal-BERT** model for contract analysis, achieving 89% accuracy in legal Q&A (+27% over standalone LLM), 84.76% accuracy in contract clause classification, and an 88.7% F1-score in risk detection. The system employs a scalable three-tier architecture â€” React.js frontend, Node.js/Express middleware, and FastAPI AI backend â€” supported by MongoDB and Pinecone vector databases.

Key features include: (1) an AI-powered legal chatbot using Google Gemini / LLaMA 3.3 70B for context-aware legal advice with source citations, (2) an intelligent contract review engine with ML-based clause classification and 20+ Indian law-aligned rule-based risk validators, (3) a comprehensive legal document template management system, (4) a lawyer network and appointment marketplace with verification workflow, and (5) a multi-role admin dashboard for platform governance.

A 30-user study over 2 weeks demonstrated a 92% task completion rate, 4.3/5 user satisfaction score, 90% cost reduction compared to traditional consultations, and 68% time savings. JURY-AI positions AI as an augmentation tool rather than a replacement for lawyers, combining AI scalability with human judgment to make justice accessible to all.

---

<div style="page-break-after: always;"></div>

## INDEX

| SR NO. | Content | Page No. |
|--------|---------|----------|
| I | Title Page | |
| II | Certificate | |
| III | Student Details | |
| IV | Undertaking by Students | |
| V | Acknowledgements | |
| VI | Abstract | |
| VII | Index | |
| VIII | List of Figures | |
| IX | List of Tables | |
| 1 | Introduction | |
| | 1.1 Purpose | |
| | 1.2 Scope | |
| | 1.3 Motivation | |
| | 1.4 Objectives | |
| 2 | Literature Survey | |
| 3 | Problem Statement | |
| 4 | Software Requirement Specification | |
| 5 | Proposed System Architecture | |
| 6 | System Design (UML Diagrams) | |
| | 6.1 Use Case Diagram | |
| | 6.2 Activity Diagram | |
| | 6.3 Class Diagram | |
| | 6.4 Sequence Diagrams | |
| | 6.5 Data Flow Diagrams (Level 0, 1, 2) | |
| | 6.6 Entity Relationship Diagram | |
| 7 | Project Implementation | |
| 8 | Test Cases | |
| 9 | GUI & Working Modules | |
| 10 | Project Plan | |
| 11 | Analysis, Future Work & Conclusion | |
| 12 | References | |

---

## LIST OF FIGURES

| SR NO. | Figure Name | Page No. |
|--------|-------------|----------|
| 1 | Fig 5.1 Proposed System Architecture | |
| 2 | Fig 6.1 Use Case Diagram | |
| 3 | Fig 6.2 Activity Diagram | |
| 4 | Fig 6.3 Class Diagram | |
| 5 | Fig 6.4 Sequence Diagram â€“ User Authentication | |
| 6 | Fig 6.5 Sequence Diagram â€“ AI Chat Query | |
| 7 | Fig 6.6 Sequence Diagram â€“ Document Upload | |
| 8 | Fig 6.7 Data Flow Diagram (Level 0) | |
| 9 | Fig 6.8 Data Flow Diagram (Level 1) | |
| 10 | Fig 6.9 Entity Relationship Diagram | |
| 11 | Fig 7.1 Project Flowchart | |
| 12 | Fig 9.1 Home Page UI | |
| 13 | Fig 9.2 AI Chat Interface | |
| 14 | Fig 9.3 Contract Review UI | |
| 15 | Fig 9.4 Templates Page UI | |
| 16 | Fig 9.5 Lawyer Network UI | |
| 17 | Fig 9.6 Admin Dashboard UI | |

## LIST OF TABLES

| SR NO. | Name of Table | Page No. |
|--------|---------------|----------|
| 1 | Literature Survey | |
| 2 | RAG Performance Results | |
| 3 | Clause Classification Results | |
| 4 | Risk Detection Results | |
| 5 | User Study Results | |
| 6 | Project Plan | |

---

<div style="page-break-after: always;"></div>

## 1. INTRODUCTION

In today's era of digital transformation, ensuring accessible, affordable, and reliable legal services is critical for societal well-being. The JURY-AI project stands at the intersection of artificial intelligence, natural language processing, and legal technology, providing an innovative solution to the systemic challenges faced by individuals, small businesses, and legal professionals in India. This project introduces a comprehensive AI-powered legal assistance platform that leverages Retrieval-Augmented Generation (RAG), fine-tuned transformer models, and intelligent rule-based systems to deliver accurate, context-aware legal guidance.

The Indian legal system is one of the most burdened in the world, with over 4.5 million pending cases and a lawyer-to-citizen ratio of 1:1,250. Legal consultations typically cost between â‚¹3,000 and â‚¹15,000, placing quality legal services beyond the reach of millions. Consumers, small business owners, and everyday citizens often struggle to understand their rights, review contracts, or find suitable legal counsel for routine matters such as tenant disputes, employment agreements, or business contracts.

JURY-AI seeks to address these challenges by offering a multi-faceted digital platform that combines several AI technologies into a unified, user-friendly system. At its core, the platform uses **Retrieval-Augmented Generation (RAG)** to provide grounded, citation-backed responses to legal queries. Unlike standalone Large Language Models that are prone to hallucination â€” generating plausible but factually incorrect responses â€” RAG grounds every response in actual legal documents stored in a vector database, ensuring accuracy and reliability in a domain where precision is paramount.

The platform's **contract review engine** employs a fine-tuned **Legal-BERT** model (pre-trained on 12GB of legal text) for clause classification across 15 categories, combined with 20+ rule-based validators aligned with Indian statutes such as the Indian Contract Act 1872, Industrial Disputes Act 1947, and the Arbitration and Conciliation Act 1996. This hybrid approach â€” combining neural network classification with symbolic rule-based validation â€” ensures both breadth of coverage and depth of legal specificity.

Beyond AI capabilities, JURY-AI provides a complete ecosystem for legal services. A **template management system** allows users to browse, download, and customize pre-built legal document templates organized by category. A **lawyer network and appointment marketplace** connects users with verified legal professionals, complete with specialization filtering, availability calendars, and a verification workflow managed by platform administrators. The **multi-role system** supports three distinct user types â€” regular users, lawyers, and administrators â€” each with tailored dashboards and permissions.

The system architecture follows a scalable three-tier design: a React.js frontend with TypeScript for type safety and component-based UI, a Node.js/Express.js middleware backend handling authentication, business logic, and data management, and a FastAPI-based AI backend orchestrating all machine learning operations. The data layer combines MongoDB Atlas for structured data storage with Pinecone for high-performance vector similarity search.

Looking towards the future, JURY-AI envisions expanding to include multilingual support (Hindi, Marathi, Tamil, Telugu) using IndicBERT, mobile applications for broader accessibility, integration with Indian case law databases containing 500,000+ judgments, and explainable AI features to increase transparency and trust. The platform is designed with scalability at its core, supporting linear horizontal scaling to 500+ concurrent users.

In conclusion, JURY-AI is more than a technical initiative â€” it is a commitment to making justice accessible to every citizen. By combining AI scalability and consistency with human legal expertise, the platform empowers individuals and businesses to understand their rights, review contracts intelligently, and connect with qualified legal professionals. Welcome to JURY-AI, where AI meets the pursuit of justice.

### 1.1 Purpose

The purpose of JURY-AI is to create an accessible, intelligent, and trustworthy platform that democratizes legal services in India. The platform aims to provide instant, AI-powered legal guidance backed by retrieved legal documents, ensuring users receive accurate information without the prohibitive costs of traditional consultations. By bridging the gap between complex legal knowledge and everyday users, JURY-AI empowers individuals to make informed legal decisions, review contracts for risks, access standardized legal templates, and connect with verified lawyers when professional counsel is needed.

### 1.2 Scope

The scope of JURY-AI encompasses the following major functional areas:

1. **AI-Powered Legal Q&A:** A RAG-based chatbot that processes natural language legal queries, retrieves relevant documents from a vector database, and generates context-aware responses with confidence scoring and source citations.

2. **Contract Review & Risk Analysis:** An intelligent document analysis engine combining ML-based clause classification (15 clause types) with 20+ rule-based validators aligned with Indian law to identify risks, missing clauses, and provide actionable suggestions.

3. **Legal Template Management:** A categorized repository of pre-built legal document templates (Contracts, Agreements, Legal Forms, Notices, Compliance Documents, HR Documents) with dynamic field filling, download tracking, and admin-managed upload workflow.

4. **Lawyer Network & Appointments:** A marketplace connecting users with verified lawyers, featuring specialization-based search, profile management, availability calendars, and an admin-driven verification workflow.

5. **Multi-Role Administration:** A comprehensive admin dashboard supporting user management, lawyer verification, template moderation, system analytics, and platform configuration.

6. **Security & Compliance:** JWT-based authentication, role-based access control, rate limiting, CSRF protection, input validation, and data encryption adhering to privacy standards.

### 1.3 Motivation

The motivation behind JURY-AI stems from the acute legal access crisis in India. With 4.5 million pending cases, a lawyer-to-citizen ratio of 1:1,250, and consultation costs of â‚¹3,000â€“â‚¹15,000, the vast majority of India's population â€” particularly in tier-2 and tier-3 cities â€” cannot access quality legal services for routine matters. Recent advances in AI, particularly in natural language processing with models like BERT and GPT, combined with retrieval-augmented generation techniques, present an unprecedented opportunity to bridge this gap.

The project is further motivated by the limitations of existing legal tech solutions. Platforms like LawGeex focus on enterprise contract review but lack Indian law specificity. ROSS Intelligence provided NLP-powered legal research but shut down in 2021. DoNotPay offers consumer templates but lacks sophisticated analysis. None of these solutions combine AI-powered Q&A, contract analysis, template management, and lawyer booking into a single, India-focused platform â€” which is exactly what JURY-AI delivers.

### 1.4 Objectives

1. Develop a hybrid RAG architecture combining retrieval-based grounding with domain-adapted classification to achieve high accuracy in legal Q&A while mitigating LLM hallucination.
2. Build an intelligent contract review engine using fine-tuned Legal-BERT for clause classification and rule-based validators for Indian law-specific risk detection.
3. Create a scalable three-tier system architecture (React/Node.js/FastAPI) supporting 500+ concurrent users with linear horizontal scaling.
4. Implement a comprehensive legal template system with category-based organization, dynamic field filling, and admin-managed workflows.
5. Develop a lawyer network marketplace with verification workflow, availability management, and user-friendly search and booking interfaces.
6. Achieve measurable impact: 90% cost reduction, 68% time savings, and 92% task completion rate compared to traditional legal consultation methods.
7. Ensure platform security through JWT authentication, role-based access control, rate limiting, CSRF protection, and comprehensive audit logging.

---

<div style="page-break-after: always;"></div>

## 2. LITERATURE SURVEY

| Sr. No | Paper Title | Author Name | Year | Journal/Conference | Objective | Methodology | Analysis/Result | Research Gap | Future Work |
|--------|-------------|-------------|------|--------------------|-----------|-------------|-----------------|-------------|-------------|
| 1 | BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding | J. Devlin, M. W. Chang, K. Lee, K. Toutanova | 2018 | arXiv (Google AI) | To propose a general-purpose language representation model using bidirectional pre-training. | Transformer architecture with masked language modeling and next sentence prediction pre-training. | Achieved state-of-the-art results on 11 NLP benchmarks including question answering and natural language inference. | General-purpose model not optimized for domain-specific tasks like legal text processing. Requires fine-tuning for specialized domains. | Domain-specific pre-training on legal corpora to improve performance on legal NLP tasks. |
| 2 | LEGAL-BERT: The Muppets Straight Out of Law School | I. Chalkidis, M. Fergadiotis, P. Malakasiotis, N. Aletras, I. Androutsopoulos | 2020 | arXiv | To develop a BERT model pre-trained on legal text for improved performance on legal NLP tasks. | Pre-trained BERT on 12GB of diverse legal text including contracts, court cases, and legislation. | Outperformed base BERT by 6.44% on contract extraction, entity recognition, and judgment prediction tasks. | Pre-trained primarily on US and European legal texts; limited coverage of Indian legal statutes and case law. | Fine-tuning on Indian legal corpus and extending to multilingual legal text processing. |
| 3 | Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks | P. Lewis, E. Perez, A. Piktus, et al. | 2020 | arXiv (Facebook AI) | To combine retrieval mechanisms with generative models to ground LLM responses in factual documents. | Hybrid architecture combining a dense passage retriever with a sequence-to-sequence generator. | Reduced hallucination by 40%, improved factual accuracy, and enabled source attribution in generated responses. | High computational cost; requires robust vector databases for efficient retrieval at scale. | Lightweight RAG architectures with cross-encoder reranking for improved precision. |
| 4 | AI in Legal Tech: Trends and Applications | S. Agarwal | 2023 | IEEE Access | To survey current trends and applications of AI in the legal technology sector. | Comprehensive literature review of AI applications in contract analysis, legal research, and case prediction. | Identified growing adoption of NLP and ML in legal workflows; highlighted cost reduction and efficiency improvements. | Most solutions focused on Western legal systems; limited work on Indian legal frameworks and multilingual support. | Development of India-specific legal AI platforms with support for Hindi and regional languages. |

---

<div style="page-break-after: always;"></div>

## 3. PROBLEM STATEMENT

The Indian legal system serves over 1.4 billion citizens but faces fundamental challenges that severely limit access to justice. The current legal services ecosystem is fraught with inefficiencies, high costs, and systemic barriers that disproportionately affect common citizens, small businesses, and individuals in tier-2 and tier-3 cities. Key stakeholders â€” including individuals seeking legal advice, small business owners reviewing contracts, lawyers managing their practice, and regulatory authorities â€” face significant challenges in accessing timely, accurate, and affordable legal services.

### Key Challenges:

**1. Prohibitive Cost of Legal Services:**
- Legal consultations in India cost â‚¹3,000â€“â‚¹15,000 per session, making quality legal advice unaffordable for the majority of the population.
- Routine legal tasks such as contract review, document drafting, and understanding employment rights require expensive professional assistance.
- Small businesses and startups cannot afford dedicated legal teams, exposing them to contractual risks and compliance failures.

**2. Severe Shortage of Legal Professionals:**
- India has a lawyer-to-citizen ratio of 1:1,250, far below the recommended standards for access to justice.
- 4.5 million cases are pending across Indian courts, creating massive delays in dispute resolution.
- Rural and semi-urban areas have even fewer legal professionals, creating geographic access barriers.

**3. LLM Hallucination in Legal Contexts:**
- Standalone Large Language Models (LLMs) generate plausible but factually incorrect responses â€” a phenomenon known as "hallucination" â€” which is critically dangerous in legal contexts where precision and accuracy are paramount.
- Without grounding in authoritative legal documents, AI systems may provide incorrect legal guidance that could lead to adverse legal consequences for users.

**4. Lack of Indian Law-Specific AI Tools:**
- Existing legal AI platforms (LawGeex, Casetext CoCounsel, DoNotPay) are designed primarily for Western legal systems (US, UK, EU).
- Indian-specific statutes such as the Indian Contract Act 1872, Industrial Disputes Act 1947, FEMA regulations, and SARFAESI Act require specialized rule-based validation that general-purpose AI models cannot provide.
- No existing platform combines AI-powered Q&A, contract analysis, template management, and lawyer booking in a single India-focused solution.

**5. Contract Review Complexity:**
- Contracts contain complex legal language with clauses covering liability, indemnity, termination, non-compete, jurisdiction, force majeure, and more.
- Individuals and small businesses often sign contracts without understanding hidden risks such as unlimited liability, unilateral amendment rights, or unfavorable jurisdiction clauses.
- Manual contract review by lawyers is time-consuming (25+ minutes per query) and expensive.

**6. Fragmented Legal Service Delivery:**
- Users must navigate multiple platforms for different legal needs â€” one for legal advice, another for document templates, and yet another to find a lawyer.
- There is no unified platform that provides end-to-end legal assistance from initial query to professional consultation.
- Lawyer discovery is opaque, with no standardized verification or rating systems.

## 4. SOFTWARE REQUIREMENT SPECIFICATION

### 1. Introduction

#### 1.1 Purpose
JURY-AI is an AI-powered legal assistance platform designed to democratize access to legal services in India. The primary purpose of this software is to provide instant, reliable, and affordable legal guidance to individuals, small businesses, and legal professionals. The platform combines Retrieval-Augmented Generation for legal Q&A, fine-tuned Legal-BERT for contract analysis, a legal template repository, and a lawyer appointment marketplace into a unified system.

#### 1.2 Scope
The scope of JURY-AI includes the development and deployment of a comprehensive web application featuring AI-powered legal chat, intelligent contract review, legal template management, lawyer network with verification workflow, and administrative dashboard. The platform integrates multiple AI services including Google Gemini, LLaMA 3.3 70B (via Groq), HuggingFace embedding models, and Pinecone vector database for semantic search.

#### 1.3 Audience
The intended audience for this document includes:
- **Users:** Individuals, small business owners, and students seeking legal guidance.
- **Lawyers:** Legal professionals seeking to expand their practice and connect with clients.
- **Administrators:** Platform operators responsible for user management, lawyer verification, and system governance.
- **Developers:** The technical team responsible for building and maintaining the platform.
- **Project Managers:** Those overseeing the project to ensure it meets objectives and deadlines.

#### 1.4 Definitions and Acronyms
- **RAG:** Retrieval-Augmented Generation â€” AI technique combining document retrieval with language generation.
- **Legal-BERT:** A BERT model pre-trained on 12GB of legal text for legal NLP tasks.
- **LLM:** Large Language Model â€” AI models trained on vast text data for language understanding and generation.
- **JWT:** JSON Web Token â€” compact, URL-safe token for authentication.
- **CORS:** Cross-Origin Resource Sharing â€” mechanism for controlling resource access across origins.
- **CSRF:** Cross-Site Request Forgery â€” attack prevention mechanism.
- **NLP:** Natural Language Processing.
- **IoT:** Internet of Things.

### 2. Overall Description

#### 2.1 Product Perspective
JURY-AI is a standalone web-based platform operating as a three-tier architecture. It integrates with external AI services (Google Gemini, Groq, Pinecone, HuggingFace) and can be deployed on cloud infrastructure (Railway, AWS, Azure). The system is designed for independent operation while maintaining scalability for future mobile and API-based integrations.

#### 2.2 Product Functions
- **AI-Powered Legal Q&A:** RAG-based chatbot with vector search, confidence scoring, and source citations.
- **Contract Review:** ML-based clause classification with rule-based Indian law risk detection.
- **Template Management:** Categorized legal document templates with dynamic field filling and download tracking.
- **Lawyer Network:** Verified lawyer profiles with specialization search, ratings, and availability.
- **Admin Dashboard:** User management, lawyer verification, template moderation, and system analytics.
- **Authentication & Authorization:** Multi-role JWT authentication with role-based access control.

#### 2.3 User Classes and Characteristics
- **Users (Regular):** Individuals seeking legal guidance â€” need simple, intuitive interfaces for asking questions, reviewing contracts, downloading templates, and finding lawyers.
- **Lawyers:** Legal professionals â€” need professional profile management, verification workflow, availability calendars, and client communication tools.
- **Administrators:** Platform operators â€” need comprehensive dashboards for user management, lawyer verification, template governance, and system monitoring.

#### 2.4 Operating Environment
- **Hardware:** Cloud servers (Railway/AWS/Azure), user devices (PCs, smartphones, tablets).
- **Software:**
  - Frontend: React.js 18.2 with TypeScript
  - Backend: Node.js 18 with Express.js and TypeScript
  - AI Backend: Python 3.8+ with FastAPI
  - Contract Review Backend: Python 3.8+ with FastAPI
  - Database: MongoDB Atlas
  - Vector Database: Pinecone (serverless)
- **Network:** Stable internet connectivity, HTTPS for secure communication, RESTful APIs for data exchange.

#### 2.5 Design and Implementation Constraints
- **Scalability:** Must support 500+ concurrent users with linear horizontal scaling.
- **Latency:** AI responses must be delivered within 2â€“3 seconds average.
- **Security:** JWT authentication, bcrypt password hashing, rate limiting, CSRF protection, input validation.
- **API Dependencies:** Relies on third-party APIs (Google Gemini, Groq, Pinecone) with rate limit considerations.
- **Context Window:** LLM context window of 8,192 tokens limits multi-document reasoning.

#### 2.6 Assumptions and Dependencies
- MongoDB Atlas cluster is available and stable for production workloads.
- Pinecone serverless index provides sub-100ms query latency.
- Google Gemini API and/or Groq API are available for LLM inference.
- Users have modern web browsers (Chrome, Firefox, Safari, Edge) with JavaScript enabled.
- Internet connectivity is available for all platform operations.

### 3. Functional Requirements

#### 3.1 AI Legal Q&A
- The system must accept natural language legal queries and return AI-generated responses grounded in retrieved legal documents.
- Responses must include confidence scores and source citations.
- Query history must be maintained per user.
- Users must be able to provide feedback (helpful/not helpful) on responses.

#### 3.2 Contract Review
- The system must accept uploaded contracts (PDF, DOCX, TXT formats).
- The system must classify contract clauses into 15 categories using ML.
- The system must detect risks using 20+ Indian law-aligned rule-based validators.
- Results must include risk level, risk score, key clauses found, missing clauses, and actionable suggestions.

#### 3.3 Template Management
- Users must be able to browse templates by category (Contracts, Agreements, Legal Forms, Notices, Compliance, HR).
- Users must be able to preview, download, and fill dynamic fields in templates.
- Admins must be able to create, edit, delete, and upload templates.
- Download counts must be tracked per template.

#### 3.4 Lawyer Network
- Users must be able to search lawyers by specialization, location, rating, and experience.
- Lawyers must be able to manage their profiles including availability, specializations, and consultation fees.
- Admins must be able to verify/reject lawyer registrations.
- Verified lawyers must be distinguished with a verification badge.

### 4. Non-Functional Requirements

#### 4.1 Performance Requirements
- **Response Time:** AI queries must be processed within 3 seconds average (embedding 120ms, retrieval 85ms, reranking 340ms, LLM inference 1,650ms, post-processing 105ms).
- **Throughput:** Must handle 10,000+ transactions per day.
- **Concurrent Users:** Must support 500+ concurrent users.

#### 4.2 Reliability Requirements
- **Uptime:** 99.5% uptime target.
- **Fault Tolerance:** Graceful degradation when AI services are unavailable (fallback to heuristic classifiers).
- **Backup:** Regular MongoDB Atlas automated backups.

#### 4.3 Usability Requirements
- **User Interface:** Intuitive, modern design accessible to non-technical users.
- **Responsive Design:** Compatible with desktop, tablet, and mobile devices.
- **Accessibility:** Compliance with WCAG accessibility standards.

#### 4.4 Security Requirements
- **Authentication:** JWT tokens with HTTP-only cookies; bcrypt password hashing with cost factor 12.
- **Authorization:** Role-based access control (User, Lawyer, Admin).
- **Data Protection:** HTTPS for all communications; input validation and sanitization.
- **Rate Limiting:** 100 requests per 15 minutes (general), 5 per 15 minutes (authentication).
- **CSRF Protection:** Origin-based CSRF guard for all unsafe HTTP methods.

### 5. Interface Requirements

#### 5.1 User Interfaces
- **Web Interface:** React.js SPA with role-based dashboards, forms, chat interfaces, and analytics views.
- **Responsive Design:** CSS media queries for mobile, tablet, and desktop layouts.

#### 5.2 Software Interfaces
- **REST APIs:** Express.js backend providing RESTful endpoints for all CRUD operations.
- **AI Service APIs:** FastAPI endpoints for legal Q&A and contract review.
- **External APIs:** Google Gemini API, Groq API, Pinecone API, HuggingFace Models.

#### 5.3 Communication Interfaces
- **Protocols:** HTTPS for secure communication; RESTful APIs for data exchange.
- **WebSocket:** Socket.io for real-time notifications (prepared for future implementation).

### 6. System Requirements

#### 6.1 Hardware Requirements
- **Servers:** Cloud instances (Railway, AWS EC2 t3.large or equivalent).
- **GPU (for training):** NVIDIA A100 40GB for Legal-BERT fine-tuning.
- **User Devices:** PCs, smartphones, and tablets with modern web browsers.

#### 6.2 Software Requirements
- **Frontend:** Node.js 16+, React 18.2, TypeScript, Axios, React Router.
- **Backend:** Node.js 18, Express.js, TypeScript, Mongoose, JWT, Multer.
- **AI Backend:** Python 3.8+, FastAPI, LangChain, Pinecone Client, Sentence-Transformers.
- **Contract Review:** Python 3.8+, FastAPI, scikit-learn, joblib, HuggingFace Transformers.
- **Database:** MongoDB 6.0+, Pinecone (serverless).
- **DevOps:** Docker, Git, GitHub Actions, Railway CLI.

#### 6.3 Network Requirements
- **Bandwidth:** Sufficient for real-time AI inference and document upload/download.
- **Connectivity:** Reliable internet for MongoDB Atlas, Pinecone, and LLM API communication.

---

<div style="page-break-after: always;"></div>

## 5. PROPOSED SYSTEM ARCHITECTURE

### Fig 5.1: System Architecture Diagram

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                    CLIENT LAYER (React.js + TypeScript)          â”‚
â”‚                           Port: 3000                            â”‚
â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â” â”‚
â”‚  â”‚ User Portal  â”‚ Lawyer Portal â”‚ Admin Panel  â”‚ Auth System  â”‚ â”‚
â”‚  â”‚ â€¢ AI Chat    â”‚ â€¢ Profile     â”‚ â€¢ User Mgmt  â”‚ â€¢ Login      â”‚ â”‚
â”‚  â”‚ â€¢ Contract   â”‚ â€¢ Availabilityâ”‚ â€¢ Lawyer     â”‚ â€¢ Register   â”‚ â”‚
â”‚  â”‚   Review     â”‚ â€¢ Consults    â”‚   Verify     â”‚ â€¢ JWT Auth   â”‚ â”‚
â”‚  â”‚ â€¢ Templates  â”‚               â”‚ â€¢ Templates  â”‚ â€¢ RBAC       â”‚ â”‚
â”‚  â”‚ â€¢ Lawyer Net â”‚               â”‚ â€¢ Analytics  â”‚              â”‚ â”‚
â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”´â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”´â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”´â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜ â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                            â”‚
            â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¼â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
            â–¼               â–¼               â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â” â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â” â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  EXPRESS.js     â”‚ â”‚  CHATBOT     â”‚ â”‚  CONTRACT REVIEW     â”‚
â”‚  BACKEND        â”‚ â”‚  BACKEND     â”‚ â”‚  BACKEND             â”‚
â”‚  Port: 5000     â”‚ â”‚  Port: 8000  â”‚ â”‚  Port: 8001          â”‚
â”‚                 â”‚ â”‚              â”‚ â”‚                      â”‚
â”‚ â€¢ Auth Routes   â”‚ â”‚ â€¢ RAG Query  â”‚ â”‚ â€¢ Document Parser    â”‚
â”‚ â€¢ Admin Routes  â”‚ â”‚ â€¢ Vector     â”‚ â”‚ â€¢ ML Classifier      â”‚
â”‚ â€¢ Template CRUD â”‚ â”‚   Search     â”‚ â”‚   (Legal-BERT /      â”‚
â”‚ â€¢ Lawyer Routes â”‚ â”‚ â€¢ LLM Chain  â”‚ â”‚    sklearn)          â”‚
â”‚ â€¢ Chat Routes   â”‚ â”‚ â€¢ Model      â”‚ â”‚ â€¢ Indian Law Rules   â”‚
â”‚ â€¢ Rate Limiting â”‚ â”‚   Caching    â”‚ â”‚   (20+ validators)   â”‚
â”‚ â€¢ CSRF Guard    â”‚ â”‚ â€¢ Analytics  â”‚ â”‚ â€¢ Review Engine      â”‚
â”‚ â€¢ Helmet/CORS   â”‚ â”‚              â”‚ â”‚ â€¢ Prometheus Metrics â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”˜ â””â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”˜ â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
         â”‚                 â”‚                     â”‚
         â–¼                 â–¼                     â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                       DATA LAYER                                â”‚
â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”   â”‚
â”‚  â”‚   MongoDB Atlas   â”‚  â”‚   Pinecone Vector DB             â”‚   â”‚
â”‚  â”‚   â€¢ Users         â”‚  â”‚   â€¢ 768-dim embeddings           â”‚   â”‚
â”‚  â”‚   â€¢ Lawyers       â”‚  â”‚   â€¢ Cosine similarity            â”‚   â”‚
â”‚  â”‚   â€¢ Templates     â”‚  â”‚   â€¢ Sub-100ms queries            â”‚   â”‚
â”‚  â”‚   â€¢ Chats         â”‚  â”‚   â€¢ Legal document chunks        â”‚   â”‚
â”‚  â”‚   â€¢ Documents     â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜   â”‚
â”‚  â”‚   â€¢ Legal Queries â”‚                                         â”‚
â”‚  â”‚   â€¢ Analytics     â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”   â”‚
â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜  â”‚   External AI Services           â”‚   â”‚
â”‚                         â”‚   â€¢ Google Gemini API             â”‚   â”‚
â”‚                         â”‚   â€¢ Groq API (LLaMA 3.3 70B)     â”‚   â”‚
â”‚                         â”‚   â€¢ HuggingFace Models            â”‚   â”‚
â”‚                         â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜   â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

The JURY-AI system architecture consists of the following layers:

### 1. Client Layer (React.js Frontend)
The frontend is a React.js Single Page Application (SPA) built with TypeScript for type safety. It provides role-based dashboards for three user types:
- **User Portal:** AI chat interface, contract review upload, template browsing, and lawyer network search.
- **Lawyer Portal:** Professional profile management, availability calendar, and consultation handling.
- **Admin Panel:** User management, lawyer verification workflow, template moderation, and system analytics.
- **Authentication System:** Login/register modals, JWT-based session management, and role-based route protection.

### 2. Express.js Backend (API Gateway)
The Node.js/Express.js backend serves as the API gateway handling all business logic:
- **Authentication:** JWT token generation with HTTP-only cookies, bcrypt password hashing, role-based middleware.
- **Security Middleware:** Helmet for security headers, CORS configuration, rate limiting (100 req/15min), CSRF origin guard.
- **Route Handlers:** RESTful APIs for auth, admin, chat, templates, and lawyers.
- **Database Integration:** Mongoose ODM for MongoDB operations with optimized indexes.

### 3. Chatbot Backend (FastAPI â€” AI Service)
The Python FastAPI service handles all AI/ML operations for legal Q&A:
- **RAG Pipeline:** Query embedding â†’ Pinecone vector search (top-5) â†’ LLM generation with context.
- **LLM Integration:** Dual-provider support â€” Groq (LLaMA 3.3 70B) as primary, Google Gemini as fallback.
- **Model Caching:** Pre-loaded embedding models and Pinecone indexes for sub-second latency.
- **Analytics Tracking:** Query logging, response time monitoring, and feedback collection.

### 4. Contract Review Backend (FastAPI â€” ML Service)
A dedicated Python FastAPI service for contract analysis:
- **Document Parser:** Extracts text from PDF, DOCX, and TXT files with clause segmentation.
- **ML Classifier:** Fine-tuned Legal-BERT or sklearn pipeline for 15-class clause classification.
- **Indian Law Rules Engine:** 20+ rule-based validators checking for risks under Indian Contract Act, Industrial Disputes Act, Arbitration Act, FEMA, SARFAESI, and more.
- **Review Engine:** Combines ML classification and rule-based analysis into comprehensive risk reports.

### 5. Data Layer
- **MongoDB Atlas:** Primary database storing users, lawyers, templates, chats, documents, legal queries, and analytics across 7 collections.
- **Pinecone Vector DB:** Stores 768-dimensional document embeddings with cosine similarity for semantic search with sub-100ms latency.
- **External AI Services:** Google Gemini API and Groq API for LLM inference; HuggingFace for embedding models.

---

<div style="page-break-after: always;"></div>

## 6. SYSTEM DESIGN

### A. UML Diagrams

### 6.1 Use Case Diagram

**Fig 6.1: Use Case Diagram**

```mermaid
graph LR
    subgraph Actors
        U[User]
        L[Lawyer]
        A[Admin]
    end

    subgraph "JURY-AI System"
        UC1[Register/Login]
        UC2[Ask Legal Question via AI Chat]
        UC3[Upload & Review Contract]
        UC4[Browse & Download Templates]
        UC5[Search Lawyer Network]
        UC6[Book Consultation]
        UC7[Manage Profile]
        UC8[Manage Availability]
        UC9[Handle Consultations]
        UC10[Manage Users]
        UC11[Verify/Reject Lawyers]
        UC12[Manage Templates]
        UC13[View Analytics & Stats]
        UC14[View Query History]
        UC15[Provide Feedback]
    end

    U --> UC1
    U --> UC2
    U --> UC3
    U --> UC4
    U --> UC5
    U --> UC6
    U --> UC14
    U --> UC15

    L --> UC1
    L --> UC7
    L --> UC8
    L --> UC9

    A --> UC1
    A --> UC10
    A --> UC11
    A --> UC12
    A --> UC13
```

**Description:** The Use Case Diagram illustrates the interactions between three primary actors (User, Lawyer, Admin) and the JURY-AI system. Users can register/login, ask legal questions via AI chat, upload contracts for review, browse templates, search the lawyer network, and book consultations. Lawyers manage their profiles and availability and handle client consultations. Administrators manage users, verify lawyers, moderate templates, and view platform analytics.

---

### 6.2 Activity Diagram

**Fig 6.2: Activity Diagram â€” AI Legal Query Processing**

```mermaid
flowchart TD
    Start([User Asks Legal Question]) --> Validate{Valid Input?}
    Validate -->|No| Error[Show Error Message]
    Error --> End1([End])
    Validate -->|Yes| Embed[Embed Query with AI Model]
    Embed --> Search[Search Pinecone Vector DB - Top 5]
    Search --> Confidence[Calculate Confidence Score]
    Confidence --> Context[Create Document Context]
    Context --> LLM[Query LLM - Gemini/LLaMA]
    LLM --> Process[Process AI Response]
    Process --> Store{MongoDB Available?}
    Store -->|Yes| Save[Save Query & Response to DB]
    Save --> Track[Track Analytics Event]
    Store -->|No| Skip[Skip DB Storage]
    Track --> Format[Format Response with Citations]
    Skip --> Format
    Format --> Display[Display Response to User]
    Display --> Feedback{User Provides Feedback?}
    Feedback -->|Yes| SaveFB[Update Query Feedback]
    Feedback -->|No| End2([End])
    SaveFB --> End2
```

**Description:** This Activity Diagram shows the complete flow of an AI legal query from user input to response display. The process involves input validation, query embedding, vector database search, confidence calculation, LLM inference, response processing, database storage, analytics tracking, and optional user feedback collection.

---

### 6.3 Class Diagram

**Fig 6.3: Class Diagram**

```mermaid
classDiagram
    class User {
        +ObjectId _id
        +String name
        +String email
        +String password
        +String role [user|lawyer|admin]
        +String avatar
        +Boolean isVerified
        +Boolean isActive
        +Date lastLogin
        +Profile profile
        +comparePassword(password) Boolean
        +toJSON() Object
    }

    class Lawyer {
        +ObjectId _id
        +String userId
        +String[] specialization
        +Number experience
        +String barId
        +Boolean verified
        +Number rating
        +Number totalCases
        +Number completedCases
        +Documents documents
        +Availability availability
        +Number consultationFee
    }

    class Template {
        +ObjectId _id
        +String title
        +String description
        +String category
        +String content
        +Field[] fields
        +Number downloads
        +ObjectId createdBy
        +Boolean isActive
        +String filePath
        +String fileName
        +Number fileSize
        +String mimeType
    }

    class Chat {
        +ObjectId _id
        +String userId
        +String lawyerId
        +String type [ai|lawyer]
        +String title
        +Message[] messages
        +String status [active|closed|pending]
        +String category
    }

    class Document {
        +ObjectId _id
        +String userId
        +String filename
        +String originalName
        +String fileType
        +Number fileSize
        +String filePath
        +String analysisStatus
        +AnalysisResult analysisResult
    }

    class LegalQuery {
        +ObjectId _id
        +String userId
        +String query
        +String aiResponse
        +Number confidence
        +Source[] sources
        +String feedback
        +Date timestamp
    }

    class Analytics {
        +ObjectId _id
        +String userId
        +String eventType
        +Object eventData
        +String userAgent
        +String ipAddress
        +Date timestamp
    }

    User "1" --o "0..1" Lawyer : extends
    User "1" --o "*" Chat : creates
    User "1" --o "*" Template : creates
    User "1" --o "*" Document : uploads
    User "1" --o "*" LegalQuery : makes
    User "1" --o "*" Analytics : generates
    Chat "1" --o "*" Message : contains
    Template "1" --o "*" Field : contains
    Document "1" --o "0..1" AnalysisResult : has
    LegalQuery "1" --o "*" Source : references
```

**Description:** The Class Diagram illustrates the static structure  of the JURY-AI system, depicting 7 primary classes (User, Lawyer, Template, Chat, Document, LegalQuery, Analytics), their attributes, methods, and relationships. The User class is central, with relationships extending to Lawyer profiles, Chats, Templates, Documents, Legal Queries, and Analytics events.

---

### 6.4 Sequence Diagrams

**Fig 6.4: Sequence Diagram â€” User Authentication**

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend (React)
    participant B as Backend (Express)
    participant M as Auth Middleware
    participant DB as MongoDB
    participant J as JWT Service

    U->>F: Enter credentials
    F->>F: Validate input
    F->>B: POST /api/auth/login
    B->>M: Check rate limit
    M->>B: Allow request
    B->>DB: Find user by email
    DB-->>B: Return user data
    B->>B: Compare password (bcrypt)
    alt Password Valid
        B->>J: Generate JWT token
        J-->>B: Return token
        B->>DB: Update lastLogin
        B->>B: Set HTTP-only cookie
        B-->>F: Success + token + user data
        F->>F: Store user in context
        F-->>U: Redirect to dashboard
    else Password Invalid
        B-->>F: 401 Unauthorized
        F-->>U: Show error message
    end
```

**Fig 6.5: Sequence Diagram â€” AI Chat Query**

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant CB as Chatbot Backend (FastAPI)
    participant E as Embedding Model (HuggingFace)
    participant P as Pinecone Vector DB
    participant L as LLM (Gemini/LLaMA)
    participant DB as MongoDB

    U->>F: Type legal question
    F->>CB: POST /ask (question, userId)
    CB->>CB: Track analytics
    CB->>E: Embed query (768-dim)
    E-->>CB: Return embedding vector
    CB->>P: Query vector DB (top_k=5)
    P-->>CB: Return matching documents
    CB->>CB: Calculate confidence score
    CB->>L: Query with retrieved context
    L-->>CB: Return AI response
    CB->>DB: Store query & response
    DB-->>CB: Confirm stored
    CB-->>F: Return answer with citations
    F-->>U: Display response

    opt User provides feedback
        U->>F: Click helpful/not helpful
        F->>CB: POST /feedback
        CB->>DB: Update query feedback
        CB-->>F: Success
    end
```

**Fig 6.6: Sequence Diagram â€” Contract Review**

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant CR as Contract Review Backend
    participant DP as Document Parser
    participant ML as ML Classifier
    participant IR as Indian Rules Engine
    participant RE as Review Engine

    U->>F: Upload contract file
    F->>F: Validate file (type, size)
    F->>CR: POST /review (multipart file)
    CR->>DP: Extract text from document
    DP-->>CR: Raw text + clauses
    CR->>ML: Classify clauses (15 categories)
    ML-->>CR: Clause classifications + confidence
    CR->>IR: Run 20+ Indian law validators
    IR-->>CR: Risk findings per clause
    CR->>RE: Combine results into report
    RE-->>CR: Final analysis report
    CR-->>F: Return analysis (risk level, score, suggestions)
    F-->>U: Display contract review results
```

---

### 6.5 Data Flow Diagrams

**Fig 6.7: Data Flow Diagram (Level 0) â€” Context Diagram**

```mermaid
graph LR
    U[User] -->|Legal Queries, Documents, Auth| SYS[JURY-AI System]
    L[Lawyer] -->|Profile, Availability, Consultations| SYS
    A[Admin] -->|User Mgmt, Verification, Config| SYS
    SYS -->|AI Responses, Analysis, Templates| U
    SYS -->|Notifications, Client Requests| L
    SYS -->|Reports, Analytics| A
    SYS <-->|Data Storage/Retrieval| DB[(MongoDB)]
    SYS <-->|Vector Search| VDB[(Pinecone)]
    SYS <-->|LLM Inference| AI[AI Services]
```

**Fig 6.8: Data Flow Diagram (Level 1)**

```mermaid
graph TB
    subgraph "User Processes"
        U[User]
        U -->|Login/Register| P1[1.0 Authentication]
        U -->|Ask Question| P2[2.0 AI Chat - RAG]
        U -->|Upload Contract| P3[3.0 Contract Review]
        U -->|Browse Templates| P4[4.0 Template Management]
        U -->|Search Lawyers| P5[5.0 Lawyer Network]
    end

    subgraph "Admin Processes"
        ADM[Admin]
        ADM -->|Manage Users| P6[6.0 User Management]
        ADM -->|Verify Lawyers| P7[7.0 Lawyer Verification]
        ADM -->|View Analytics| P8[8.0 Analytics]
        ADM -->|Manage Templates| P9[9.0 Template Admin]
    end

    subgraph "Data Stores"
        DS1[(Users)]
        DS2[(Lawyers)]
        DS3[(Chats)]
        DS4[(Templates)]
        DS5[(Documents)]
        DS6[(Legal Queries)]
        DS7[(Analytics)]
        DS8[(Pinecone Vectors)]
    end

    P1 <-->|User Data| DS1
    P2 -->|Store Query| DS6
    P2 <-->|Vector Search| DS8
    P3 -->|Store Analysis| DS5
    P4 <-->|Template Data| DS4
    P5 <-->|Lawyer Info| DS2
    P6 <-->|User Data| DS1
    P7 <-->|Lawyer Data| DS2
    P8 <-->|Analytics Data| DS7
    P9 <-->|Template Data| DS4
```

---

### 6.6 Entity Relationship Diagram

**Fig 6.9: Entity Relationship Diagram**

```mermaid
erDiagram
    USER ||--o{ CHAT : creates
    USER ||--o{ TEMPLATE : creates
    USER ||--o{ DOCUMENT : uploads
    USER ||--o{ LEGAL_QUERY : makes
    USER ||--o| LAWYER : "can be"
    USER ||--o{ ANALYTICS : generates
    LAWYER ||--o{ CHAT : "consults in"
    CHAT ||--|{ MESSAGE : contains
    TEMPLATE ||--|{ FIELD : contains
    DOCUMENT ||--o| ANALYSIS_RESULT : has
    LEGAL_QUERY ||--|{ SOURCE : references

    USER {
        ObjectId _id PK
        String name
        String email UK
        String password
        String role
        Boolean isVerified
        Boolean isActive
        Date lastLogin
        Date createdAt
    }

    LAWYER {
        ObjectId _id PK
        String userId FK
        StringArray specialization
        Number experience
        String barId UK
        Boolean verified
        Number rating
        Number consultationFee
    }

    TEMPLATE {
        ObjectId _id PK
        String title
        String description
        String category
        String content
        Number downloads
        ObjectId createdBy FK
        Boolean isActive
    }

    CHAT {
        ObjectId _id PK
        String userId FK
        String lawyerId FK
        String type
        String status
    }

    DOCUMENT {
        ObjectId _id PK
        String userId FK
        String filename
        String analysisStatus
    }

    LEGAL_QUERY {
        ObjectId _id PK
        String userId FK
        String query
        String aiResponse
        Number confidence
        String feedback
    }

    ANALYTICS {
        ObjectId _id PK
        String userId FK
        String eventType
        Object eventData
        Date timestamp
    }
```

**Description:** The ERD shows the relationships between 7 primary entities in the JURY-AI database. The USER entity is central, with one-to-many relationships to CHAT, TEMPLATE, DOCUMENT, LEGAL_QUERY, and ANALYTICS. A USER can optionally be a LAWYER (one-to-one). CHATs contain multiple MESSAGEs, TEMPLATEs contain FIELDs, DOCUMENTs have optional ANALYSIS_RESULTs, and LEGAL_QUERYs reference SOURCEs.
## 7. PROJECT IMPLEMENTATION

### Overview of Project Modules

**Fig 7.1: Project Module Flowchart**

```
User visits JURY-AI Platform
        â”‚
        â–¼
â”Œâ”€â”€â”€ Authentication â”€â”€â”€â”
â”‚  Register / Login     â”‚
â”‚  JWT Token Issued     â”‚
â”‚  Role Determined      â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
        â”‚
        â–¼
â”Œâ”€â”€â”€ Role-Based Routing â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                                                          â”‚
â”‚  USER                 LAWYER              ADMIN          â”‚
â”‚  â”œâ”€ AI Legal Chat     â”œâ”€ Profile Mgmt    â”œâ”€ User Mgmt  â”‚
â”‚  â”œâ”€ Contract Review   â”œâ”€ Availability    â”œâ”€ Lawyer      â”‚
â”‚  â”œâ”€ Templates         â”œâ”€ Consultations   â”‚  Verificationâ”‚
â”‚  â”œâ”€ Lawyer Network    â””â”€ Analytics       â”œâ”€ Templates   â”‚
â”‚  â””â”€ Query History                        â””â”€ Analytics   â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

---

### Module 1: Authentication & Authorization System

**Technologies Used:**
- **Frontend:** React.js AuthModal component with login/register forms
- **Backend:** Express.js with JWT (jsonwebtoken), bcrypt for password hashing
- **Database:** MongoDB Users collection with Mongoose ODM
- **Security:** HTTP-only cookies, rate limiting (5 req/15min for auth), CSRF origin guard

**Implementation Details:**

The authentication system implements a secure multi-role access control mechanism:

1. **User Registration:** Users provide name, email, password, and role (user/lawyer). Passwords are hashed using bcrypt with cost factor 12 (4,096 iterations). A JWT access token is generated and set as an HTTP-only cookie.

2. **User Login:** Email-based lookup, bcrypt password comparison, JWT token generation, lastLogin timestamp update, and role-based dashboard redirection.

3. **Role-Based Access Control (RBAC):** Three roles â€” User, Lawyer, Admin â€” each with distinct permissions enforced via Express middleware. Protected routes verify JWT tokens and check user roles before allowing access.

4. **Security Measures:** Rate limiting prevents brute-force attacks. CSRF origin guard blocks cross-origin unsafe requests. Helmet adds security headers. Input validation prevents injection attacks.

---

### Module 2: AI-Powered Legal Chatbot (RAG Pipeline)

**Technologies Used:**
- **Framework:** FastAPI (Python 3.8+)
- **LLM Providers:** Groq (LLaMA 3.3 70B Versatile) as primary, Google Gemini 2.5 Flash as fallback
- **Embeddings:** HuggingFace Sentence-Transformers (all-mpnet-base-v2, 768-dim)
- **Vector Database:** Pinecone (serverless, cosine similarity)
- **Orchestration:** LangChain for RAG chain composition
- **Caching:** In-memory model caching with `lru_cache` for fast subsequent queries

**Implementation Details:**

The RAG pipeline follows a five-stage process:

1. **Query Embedding:** User's legal question is converted into a 768-dimensional vector using the cached HuggingFace embedding model.

2. **Vector Search:** The embedding is queried against Pinecone's vector index with `top_k=5`, retrieving the 5 most semantically similar legal document chunks in under 100ms.

3. **Confidence Calculation:** Confidence score is computed based on the similarity scores of retrieved documents, indicating the reliability of the response.

4. **LLM Generation:** Retrieved document chunks are formatted as context and passed to the LLM chain. The system prompt instructs JURI AI to provide accurate, India-focused legal explanations with relevant Acts and sections, using clear language and bullet points. Temperature is set to 0.3 for consistency.

5. **Response Storage:** Query, AI response, confidence score, and source references are stored in MongoDB's LegalQueries collection. Analytics events are tracked for monitoring.

**Key Code â€” LLM Chain Setup (`chatbot-backend/modules/llm.py`):**
```python
def get_llm_chain(retriever):
    # Try Groq first, fall back to Google Gemini
    llm = None
    if GROQ_API_KEY and GROQ_API_KEY.startswith("gsk_"):
        llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=SecretStr(GROQ_API_KEY))
    if llm is None and GOOGLE_API_KEY:
        llm = ChatGoogleGenerativeAI(model="gemini-2.5-flash", temperature=0.3)
    
    system_prompt = """You are JURI AI, an AI-powered legal assistant..."""
    prompt = ChatPromptTemplate.from_messages([("system", system_prompt), ("human", "{input}")])
    question_answer_chain = create_stuff_documents_chain(llm, prompt)
    return create_retrieval_chain(retriever, question_answer_chain)
```

---

### Module 3: Contract Review Engine

**Technologies Used:**
- **Framework:** FastAPI (Python 3.8+)
- **ML Classifier:** Legal-BERT (nlpaueb/legal-bert-base-uncased) or sklearn pipeline
- **Rule Engine:** 20+ Indian law-aligned validators (1,050+ lines of rule code)
- **Document Parsing:** Text extraction from PDF, DOCX, TXT
- **Monitoring:** Prometheus metrics for request instrumentation

**Implementation Details:**

The contract review engine operates in three stages:

**Stage 1 â€” Document Parsing:**
Uploaded contracts are parsed to extract raw text. The text is segmented into individual clauses based on structural patterns (numbered sections, paragraph breaks, heading markers).

**Stage 2 â€” ML-Based Clause Classification:**
Each clause is classified into one of 15 categories using the ML classifier:
- The system first attempts to load a trained sklearn pipeline (joblib format)
- Falls back to Legal-BERT transformer model for sequence classification
- Falls back to heuristic pattern-matching classifier as final fallback

The classifier outputs a risk level (low/medium/high) and confidence score for each clause.

**Stage 3 â€” Indian Law Rule-Based Validation:**
20+ specialized validators check clauses against Indian legal statutes:

| Validator | Legal Basis | Risk Detected |
|-----------|------------|---------------|
| `check_non_compete` | Sec. 27, Indian Contract Act 1872 | Post-employment non-compete clauses |
| `check_arbitration` | Arbitration Act 1996 | Unilateral arbitrator appointment |
| `check_foreign_law` | CPC Sec. 20 | Foreign governing law clauses |
| `check_termination_period` | Labour laws | Notice period < 7 days |
| `check_indemnity` | Contract Act | No liability cap / one-sided indemnity |
| `check_ip_clauses` | Copyright Act | One-sided IP ownership |
| `check_jurisdiction` | CPC Sec. 20 | Exclusive foreign jurisdiction |
| `check_fema_compliance` | FEMA / RBI | Regulatory penalty shifting |
| `check_sarfaesi_notice` | SARFAESI Act | Enforcement without statutory notice |
| `check_non_compete` | Sec. 27 | Restraint of trade |
| `check_confidentiality` | Contract Act | Overbroad NDA (indefinite/worldwide) |
| `check_force_majeure` | Contract Act | One-sided force majeure rights |
| `check_unilateral_amendment` | Contract Act | Sole discretion amendment rights |
| `check_limit_liability` | Contract Act | Disproportionately low liability cap |
| `check_high_interest_penalty` | Usury laws | Interest rate â‰¥ 18% flagged |
| `check_asymmetric_termination` | Contract Act | One-sided termination rights |
| `check_data_privacy` | DPDP Act | Data sharing without consent |
| `check_waiver_of_statutory_rights` | Various | Waiver of statutory rights |
| `check_deposit_forfeiture` | Rent/Tenancy laws | Unconscionable deposit forfeiture |
| `check_assignment_clause` | Contract Act | Assignment without consent |

**Stage 4 â€” Report Generation:**
The Review Engine combines ML classifications and rule-based findings into a comprehensive report containing: summary, document type, overall risk level, risk score (0-100), key clauses found, missing clauses, and actionable suggestions.

---

### Module 4: Template Management System

**Technologies Used:**
- **Frontend:** React.js TemplatesPage with category filtering, search, and preview modals
- **Backend:** Express.js with Multer for file uploads, Mongoose for data operations
- **Storage:** File system for template files, MongoDB for metadata

**Implementation Details:**

Templates are organized into 6 categories: Contracts, Agreements, Legal Forms, Notices, Compliance Documents, and HR Documents. The system supports:

- **Browse & Search:** Category-based filtering with text search across title and description
- **Preview:** Modal-based template preview showing content, fields, and metadata
- **Download:** File download with automatic download counter increment
- **Dynamic Fields:** Templates define fillable fields (text, number, date, select) that users can populate
- **Admin Management:** CRUD operations for templates including file upload (PDF, DOCX, TXT), metadata editing, and activation/deactivation

---

### Module 5: Lawyer Network & Verification

**Technologies Used:**
- **Frontend:** React.js LawyerNetworkPage with specialization filters, ratings, and profile cards
- **Backend:** Express.js with Mongoose for lawyer data management
- **Admin:** Verification workflow with approve/reject actions

**Implementation Details:**

The Lawyer Network module connects users with verified legal professionals:

1. **Lawyer Registration:** Lawyers register with specializations, experience, bar council ID, consultation fee, and availability. Registration creates a Lawyer document linked to their User account.

2. **Verification Workflow:** Admin dashboard displays pending lawyer registrations. Admins review credentials and approve or reject applications. Verified lawyers receive a verification badge displayed on their profile.

3. **Search & Discovery:** Users search lawyers by specialization, location, experience, rating, and consultation fee. Results display as professional profile cards with key information.

4. **Profile Management:** Lawyers manage their profile including specializations, availability hours/days, consultation fees, and professional documents.

---

### Module 6: Admin Dashboard

**Technologies Used:**
- **Frontend:** React.js admin pages (AdminDashboardHome, AdminUsers, AdminLawyers, AdminTemplates, AdminSettings)
- **Backend:** Express.js admin routes with admin-role middleware protection
- **Analytics:** System statistics, user metrics, and platform health monitoring

**Implementation Details:**

The Admin Dashboard provides comprehensive platform governance through 5 sub-modules:

1. **Dashboard Home (AdminDashboardHome.tsx â€” 11,092 bytes):** Overview cards showing total users, lawyers, templates, and queries. Recent activity feed and system health indicators.

2. **User Management (AdminUsers.tsx â€” 17,870 bytes):** List all users with role, status, and registration date. Search, filter, and sort capabilities. Account activation/deactivation controls.

3. **Lawyer Verification (AdminLawyers.tsx â€” 21,159 bytes):** Pending verification queue with detailed lawyer profiles. Approve/reject workflow with status tracking. Verified lawyer management.

4. **Template Management (AdminTemplates.tsx â€” 28,794 bytes):** Create, edit, delete, and upload templates. Category management. Download analytics per template. File upload with validation.

5. **System Settings (AdminSettings.tsx â€” 29,897 bytes):** Platform configuration, feature flags, and system-level settings management.

---

### Development and Deployment Stack

| Component | Technology | Deployment |
|-----------|-----------|------------|
| Frontend | React.js 18.2 + TypeScript | Railway (Static) |
| Backend | Node.js 18 + Express.js + TypeScript | Railway (Container) |
| Chatbot Backend | Python 3.8+ + FastAPI | Railway (Container) |
| Contract Review Backend | Python 3.8+ + FastAPI | Railway (Container) |
| Database | MongoDB Atlas M10 | Cloud (Atlas) |
| Vector Database | Pinecone Serverless | Cloud (Pinecone) |
| Version Control | Git + GitHub | GitHub |
| CI/CD | GitHub Actions | Automated |
| Containerization | Docker | Railway |

---

<div style="page-break-after: always;"></div>

## 8. TEST CASES

### UI AND WEB FRONTEND

**1. Navigation Flow**
- **Test Case:** Ensure smooth navigation across modules (AI Chat, Contract Review, Templates, Lawyer Network, Admin Dashboard).
- **Expected Result:** Users navigate seamlessly between modules without delays or errors.
- **Observed Issue:** Some role-based routes redirected incorrectly after authentication.
- **Resolution:** Fixed race condition in AuthModal component by synchronizing redirection flow with component lifecycle.

**2. Responsive Design**
- **Test Case:** Test the application across devices (mobile, tablet, desktop).
- **Expected Result:** Layout adjusts automatically to different screen sizes.
- **Observed Issue:** Admin dashboard tables overlapped on smaller screens.
- **Resolution:** Implemented CSS media queries with responsive grid layouts and horizontal scrolling for data tables.

**3. Form Validation**
- **Test Case:** Verify input fields for login, registration, contract upload, and template creation.
- **Expected Result:** Forms reject invalid inputs and display appropriate error messages.
- **Observed Issue:** Registration form accepted passwords shorter than 8 characters.
- **Resolution:** Added comprehensive client-side and server-side validation with Joi schema validation.

**4. Authentication and User Roles**
- **Test Case:** Test login functionality for different user roles (User, Lawyer, Admin).
- **Expected Result:** Each user accesses only authorized features based on their role.
- **Observed Issue:** Admin dashboard redirect failed in production due to component unmounting before navigation completed.
- **Resolution:** Synchronized redirection flow by deferring navigation until AuthModal state was fully committed.

**5. AI Chat Interface**
- **Test Case:** Submit legal queries and verify response rendering with markdown, citations, and confidence scores.
- **Expected Result:** Responses display correctly with formatted text, source citations, and feedback buttons.
- **Observed Issue:** Long responses caused layout overflow in the chat container.
- **Resolution:** Added proper overflow scrolling and markdown rendering with code block support.

### BACKEND

**1. API Rate Limiting**
- **Test Case:** Send 101+ requests within 15 minutes from a single IP.
- **Expected Result:** Requests beyond 100 are blocked with 429 Too Many Requests response.
- **Observed Issue:** Rate limiting was too aggressive in development (100 req/15min), slowing testing.
- **Resolution:** Set 1000 req/15min for development, 100 req/15min for production.

**2. CORS Configuration**
- **Test Case:** Verify cross-origin requests from frontend (port 3000) to backend (port 5000) and AI services (port 8000).
- **Expected Result:** Valid origins are allowed; invalid origins are blocked.
- **Observed Issue:** Railway deployment URLs not included in CORS whitelist, causing 403 errors.
- **Resolution:** Added dynamic Railway domain detection (`*.up.railway.app`) in CORS middleware.

**3. JWT Authentication**
- **Test Case:** Verify token generation, validation, expiration, and role-based access control.
- **Expected Result:** Valid tokens grant access; expired/invalid tokens return 401 Unauthorized.
- **Observed Issue:** Token validation failed in production due to environment variable mismatch for JWT_SECRET.
- **Resolution:** Synchronized environment variables across all Railway services using Railway CLI.

**4. Contract Review API**
- **Test Case:** Upload contracts in various formats (PDF, DOCX, TXT) and verify analysis results.
- **Expected Result:** Complete analysis with risk level, score, clauses found, and suggestions returned.
- **Observed Issue:** Contract review backend process killed during model loading due to Railway memory constraints.
- **Resolution:** Switched from transformer-based model to sklearn pipeline to reduce memory footprint. Added heuristic fallback for when ML models are unavailable.

**5. Database Operations**
- **Test Case:** Validate CRUD operations for all 7 MongoDB collections.
- **Expected Result:** All operations complete without data loss or inconsistencies.
- **Observed Issue:** Lawyer verification status inconsistent between Admin dashboard and Lawyer Network view.
- **Resolution:** Aligned database queries to use consistent field names and added data reconciliation checks.

**6. AI Chatbot Response Quality**
- **Test Case:** Submit 100 legal Q&A pairs and measure accuracy, relevance, and source citation quality.
- **Expected Result:** â‰¥85% accuracy with relevant source citations.
- **Observed Result:** 89% accuracy achieved (+27% over standalone LLM). Faithfulness: 94%. Answer Relevance: 0.87.

---

<div style="page-break-after: always;"></div>

## 9. GUI & WORKING MODULES

### 1. GUI Overview

The JURY-AI GUI is designed to be modern, intuitive, and accessible, with role-based dashboards tailored to User, Lawyer, and Admin needs. The interface uses a dark-mode aesthetic with vibrant accent colors, glassmorphism effects, and smooth animations.

**Features of the GUI:**
- **Role-Based Access:** Distinct interfaces for Users (AI Chat, Contract Review, Templates, Lawyers), Lawyers (Profile, Availability), and Admins (User Mgmt, Verification, Templates, Analytics).
- **Responsive Design:** CSS media queries ensure compatibility across desktop, tablet, and mobile devices.
- **Interactive Elements:** Real-time chat interface, drag-and-drop file upload, modal-based previews, animated cards, and search/filter controls.
- **Modern Aesthetics:** Dark themes, gradient backgrounds, card-based layouts, hover effects, and micro-animations for premium feel.

**Tools Used for GUI Development:**
- **Frontend Framework:** React.js 18.2 with TypeScript
- **Styling:** Custom CSS with CSS variables, media queries, and glassmorphism
- **State Management:** React Context API for authentication and global state
- **Routing:** React Router for SPA navigation with protected routes
- **HTTP Client:** Axios for API communication
- **Icons & Typography:** Modern web fonts and icon libraries

### 2. Working Modules

**Home Page Module (HomePage.tsx â€” 29,388 bytes)**
- Hero section with animated tagline and call-to-action buttons
- Feature showcase cards for AI Chat, Contract Review, Templates, and Lawyer Network
- Legal facts carousel and legal news feed
- Statistics section showing platform metrics

**AI Chat Module (ChatPage.tsx â€” 25,753 bytes)**
- Full-screen chat interface with message history
- Markdown rendering for AI responses with code blocks and formatting
- Confidence score display and source citation links
- Feedback buttons (helpful/not helpful) for response quality tracking
- File attachment support for document-related queries
- Query history sidebar for past conversations

**Contract Review Module (ContractReviewPage.tsx â€” 21,952 bytes)**
- Drag-and-drop file upload area with format validation (PDF, DOCX, TXT)
- Real-time analysis progress indicator
- Results dashboard showing: overall risk level (color-coded), risk score (0-100), key clauses found, missing clauses, detailed suggestions
- Clause-by-clause breakdown with individual risk assessments
- Indian law references for flagged clauses

**Templates Module (TemplatesPage.tsx â€” 27,350 bytes)**
- Category-based grid layout with filter tabs (All, Contracts, Agreements, Legal Forms, Notices, Compliance, HR)
- Search bar for template discovery
- Template cards with title, description, category badge, and download count
- Preview modal with template content and dynamic field definitions
- One-click download with automatic counter tracking

**Lawyer Network Module (LawyerNetworkPage.tsx â€” 30,663 bytes)**
- Lawyer profile cards with name, specializations, experience, rating, and verification badge
- Filter controls for specialization, experience range, and rating
- Detailed profile view with availability, consultation fee, and contact information
- Verification status indicators (verified/pending/unverified)

**Admin Dashboard Module (AdminDashboard.tsx â€” 11,297 bytes)**
- Sidebar navigation with admin sub-modules
- Dashboard home with statistics cards and activity feed
- User management table with search, role filter, and status controls
- Lawyer verification queue with approve/reject workflow
- Template management with CRUD operations and file upload
- System settings and configuration panel

---

<div style="page-break-after: always;"></div>

## 10. PROJECT PLAN

| Sr. No. | Activity | Date |
|---------|----------|------|
| 1 | Project Initiation â€“ Define scope, objectives, and team roles | 01/08/24 |
| 2 | Gather initial requirements and study existing legal tech solutions | 14/08/24 |
| 3 | Read and understand research papers on RAG, Legal-BERT, and LegalTech | 29/08/24 |
| 4 | Research LLM models (Gemini, LLaMA), embedding models, and vector databases | 14/09/24 |
| 5 | Study Pinecone vector database and LangChain orchestration framework | 30/09/24 |
| 6 | Design system architecture (three-tier), database schema, and API contracts | 14/10/24 |
| 7 | Implement Express.js backend with authentication, RBAC, and core APIs | 28/10/24 |
| 8 | Develop React.js frontend with routing, auth modals, and page layouts | 11/11/24 |
| 9 | Build FastAPI chatbot backend with RAG pipeline and LLM integration | 25/11/24 |
| 10 | Implement contract review engine with ML classifier and Indian law rules | 09/12/24 |
| 11 | Develop template management system (CRUD, categories, file upload) | 23/12/24 |
| 12 | Build lawyer network module with profiles, search, and verification | 06/01/25 |
| 13 | Implement admin dashboard with user management and analytics | 20/01/25 |
| 14 | Integration testing across all services and deployment to Railway | 03/02/25 |
| 15 | User study with 30 participants over 2 weeks | 17/02/25 |
| 16 | Performance optimization, bug fixes, and final documentation | 03/03/25 |
| 17 | Project report preparation and submission | 17/03/25 |

**Table 10.1: Project Plan**
## 11. ANALYSIS, FUTURE WORK AND CONCLUSION

### Analysis

JURY-AI has proven to be a transformative solution in legal technology, offering a seamless platform for AI-powered legal assistance, contract analysis, and lawyer discovery. The platform's comprehensive evaluation demonstrates strong performance across all key metrics:

**Table 11.1: RAG Performance Results**

| Metric | JURY-AI Score | Baseline (No RAG) | Improvement |
|--------|--------------|-------------------|-------------|
| Accuracy | 89% | 62% | +27% |
| Faithfulness | 94% | 54% | +40% |
| Answer Relevance | 0.87 | 0.71 | +22.5% |
| BLEU-4 | 0.43 | 0.31 | +38.7% |
| ROUGE-L | 0.56 | 0.42 | +33.3% |

The RAG architecture's ablation study reveals that retrieval alone provides +18% accuracy improvement, cross-encoder reranking adds +6%, and prompt engineering adds +3%. This validates the hybrid approach of combining document retrieval with generative AI.

**Table 11.2: Clause Classification Performance**

| Clause Type | F1-Score |
|-------------|----------|
| Confidentiality | 92% |
| Payment Terms | 91% |
| Termination | 89% |
| Liability | 87% |
| Jurisdiction | 86% |
| Non-Compete | 83% |
| Force Majeure | 81% |
| IP Rights | 80% |
| Entire Agreement | 77% |
| Amendments | 75% |
| **Overall Accuracy** | **84.76%** |
| **Macro F1** | **84.1%** |

Legal-BERT demonstrates a 6.44% improvement over base BERT (78.32%), validating the value of domain-specific pre-training on legal corpora.

**Table 11.3: Risk Detection Performance**

| Metric | Score |
|--------|-------|
| Overall F1-Score | 88.7% |
| Precision | 87.1% |
| Recall | 90.4% |
| High-Risk Detection Accuracy | 94% |
| False Positive Rate | 12.9% |
| False Negative Rate | 9.6% |

The most frequently detected risks include: ambiguous termination terms (34%), unfavorable liability allocation (28%), restrictive non-compete clauses (18%), jurisdiction issues (12%), and payment ambiguity (8%).

**Table 11.4: User Study Results (30 participants, 300 sessions, 2 weeks)**

| Metric | Result |
|--------|--------|
| Task Completion Rate | 92% (276/300 sessions) |
| User Satisfaction | 4.3/5 average rating |
| Time Savings | 68% (25 min â†’ 3 min per query) |
| Cost Savings | 90% (vs â‚¹3,000â€“â‚¹15,000 per consultation) |
| Most Valued: Contract Risk Highlighting | 28/30 users |
| Most Valued: Instant Responses | 27/30 users |
| Most Valued: Source Citations | 25/30 users |
| Most Valued: Lawyer Marketplace | 22/30 users |

The platform's ease of use, robust security mechanisms, and modern interface design stand out as key strengths. Stakeholders have reported improved legal awareness and confidence in contract review. The modular architecture allows for independent scaling of compute-intensive AI operations.

**Key Strengths:**
- Hybrid RAG architecture eliminates hallucination concerns critical in legal contexts
- 20+ Indian law-specific rule validators provide depth that general-purpose AI models cannot match
- Three-tier architecture supports linear horizontal scaling to 500+ concurrent users
- Multi-role system effectively serves users, lawyers, and administrators with tailored experiences
- Operational cost of $0.13/user/month enables viable subscription pricing

**Challenges Identified:**
- Limited internet connectivity in rural areas impacts platform accessibility
- English-only system limits reach to 80% of Indians preferring Hindi/regional languages
- Context window constraints (8,192 tokens) cause 3% failure rate on complex multi-document queries
- API dependencies (Groq rate limit of 30 req/s) become bottleneck at 200+ concurrent users
- Classification accuracy for rare clause types (Amendments 75%, Entire Agreement 77%) below ideal threshold

---

### Future Work

To make JURY-AI more robust and versatile, several enhancements are planned across three horizons:

**Near-Term (6â€“12 months):**
1. **Multilingual Support:** Integration of IndicBERT for Hindi, Marathi, Tamil, and Telugu, expanding the user base 3â€“5x to serve tier-2 and tier-3 city populations.
2. **Interactive Query Refinement:** Clarification dialogs to reduce ambiguous query failures from 4% to under 1%.
3. **Extended Context Models:** Migration to Claude 3 (200K context) or GPT-4 Turbo (128K context) to improve accuracy on complex multi-document queries from 86% to 92%.
4. **Native Mobile Applications:** iOS and Android apps with offline document scanning, push notifications, and voice input, improving engagement by 40â€“50%.

**Medium-Term (1â€“2 years):**
1. **Indian Case Law Integration:** Comprehensive database of 500,000+ judgments from Supreme Court and High Courts for precedent-based Q&A and outcome prediction.
2. **Explainable AI:** LIME, attention visualization, and counterfactual explanations to increase user trust from 73% to 85% and enable lawyers to audit AI decisions.
3. **Active Learning Pipeline:** Low-confidence predictions flagged for human review, user feedback collection, and monthly model retraining for continuous 2â€“3% annual accuracy improvements.
4. **Collaborative Drafting Interface:** AI-assisted real-time contract creation with clause recommendation, risk flagging as users type, and multi-party editing.
5. **Payment Gateway Integration:** Online payment for lawyer consultations with secure escrow and automatic invoicing.
6. **Video Consultation:** WebRTC-based video calls between users and lawyers with screen sharing and recording.

**Long-Term (3â€“5 years):**
1. **Autonomous Legal Agent:** AI performing routine tasks like contract negotiation within predefined parameters, regulatory compliance monitoring with proactive alerts, and legal research with multi-step reasoning.
2. **Personalized Legal Assistant:** Learning user's legal history and preferences with contextual awareness, proactive deadline alerts, predictive analytics for legal risks, and customized strategy recommendations.
3. **Cross-Border Legal Intelligence:** Multi-jurisdictional contract support (US, UK, Singapore, UAE), international arbitration, and foreign investment compliance.
4. **Legal Education Platform:** Interactive case simulations, personalized learning paths, bar exam preparation, and continuing legal education.

---

### Conclusion

JURY-AI has successfully addressed critical challenges in Indian legal services by providing a transparent, intelligent, and accessible platform powered by cutting-edge AI technologies. The platform demonstrates that the thoughtful combination of Retrieval-Augmented Generation, domain-adapted transformer models, and rule-based legal validation can deliver reliable legal guidance at scale.

**Key Technical Achievements:**
- 89% Q&A accuracy (+27% vs standalone LLM) through RAG architecture
- 84.76% clause classification accuracy (+6.44% vs base BERT) through Legal-BERT fine-tuning
- 88.7% F1-score in risk detection through 20+ Indian law-aligned validators
- Scalable three-tier architecture supporting 500+ concurrent users at $0.13/user/month operational cost

**Key Practical Impact:**
- 90% cost reduction compared to traditional legal consultations (â‚¹3,000â€“â‚¹15,000)
- 68% time savings (25 minutes reduced to 3 minutes per query)
- 92% task completion rate across 300 user sessions
- 4.3/5 user satisfaction score

The platform's user-friendly interface and multi-role system have successfully served users, lawyers, and administrators with tailored experiences. The comprehensive template system, lawyer verification workflow, and admin dashboard provide a complete ecosystem for legal services delivery.

While the current implementation has achieved notable success, future enhancements â€” particularly multilingual support, Indian case law integration, mobile applications, and explainable AI â€” will further strengthen its impact and accessibility. JURY-AI represents a significant step forward in democratizing legal access in India, setting the stage for broader applications in legal technology.

JURY-AI positions AI as an augmentation tool rather than a replacement for lawyers, combining AI scalability and consistency with human judgment, empathy, and advocacy skills. As legal systems worldwide grapple with technology's role in justice delivery, platforms like JURY-AI represent essential infrastructure for improving access to justice.

**"Justice delayed is justice denied. With JURY AI, justice is just a conversation away."**

---

<div style="page-break-after: always;"></div>

## 12. REFERENCES

[1] J. Devlin, M. W. Chang, K. Lee, and K. Toutanova, "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding," *arXiv preprint arXiv:1810.04805*, 2018.

[2] I. Chalkidis, M. Fergadiotis, P. Malakasiotis, N. Aletras, and I. Androutsopoulos, "LEGAL-BERT: The Muppets Straight Out of Law School," *arXiv preprint arXiv:2010.02559*, 2020.

[3] P. Lewis, E. Perez, A. Piktus, et al., "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," *arXiv preprint arXiv:2005.11401*, 2020.

[4] Pinecone, "Vector Database for AI," 2024. [Online]. Available: https://www.pinecone.io/

[5] Groq, "LLaMA 3.3 70B Model Overview," 2025. [Online]. Available: https://groq.com/

[6] S. Agarwal, "AI in Legal Tech: Trends and Applications," *IEEE Access*, vol. 11, pp. 45821â€“45839, 2023.

[7] LangChain, "LangChain Documentation," 2024. [Online]. Available: https://www.langchain.com/

[8] Kaggle, "Contract Clause Classification Dataset," 2021. [Online]. Available: https://www.kaggle.com/datasets/madhurpant/contract-clause-classification

[9] Google, "Gemini API Documentation," 2024. [Online]. Available: https://ai.google.dev/

[10] MongoDB, "MongoDB Atlas Documentation," 2024. [Online]. Available: https://www.mongodb.com/docs/atlas/

[11] React.js, "React Documentation," 2024. [Online]. Available: https://react.dev/

[12] FastAPI, "FastAPI Documentation," 2024. [Online]. Available: https://fastapi.tiangolo.com/

[13] HuggingFace, "Transformers Library Documentation," 2024. [Online]. Available: https://huggingface.co/docs/transformers/

[14] Indian Contract Act, 1872. Government of India.

[15] The Arbitration and Conciliation Act, 1996. Government of India.

[16] The Information Technology Act, 2000. Government of India.

[17] The Digital Personal Data Protection Act, 2023. Government of India.

---

*Submitted to Savitribai Phule Pune University, Pune*
*Department of Artificial Intelligence and Machine Learning*
*PES's Modern College of Engineering, Pune-05*
*Academic Year 2024â€“2025*
