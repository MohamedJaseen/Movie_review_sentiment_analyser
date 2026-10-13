# Movie Review Sentiment Analyser

A full-stack machine learning project for classifying movie reviews as positive or negative using natural language processing and explainable AI. The repository includes a Python/JavaScript stack with a FastAPI backend, a React + TypeScript frontend, a Jupyter notebook for model training, and serialized model artifacts for inference.

## Overview

This project demonstrates how to build a sentiment analysis system for movie reviews from data collection to deployment. It combines:

- A trained NLP model for sentiment prediction
- A REST API for serving predictions
- A frontend dashboard for interacting with the model
- User feedback and analytics workflows
- Explainability support and dashboard insights

The project is structured to showcase a modern end-to-end ML workflow in a practical application setting.

## Features

- Sentiment classification for movie reviews
- FastAPI-based backend with modular routers
- JWT-based authentication support
- User feedback storage and analytics
- Dashboard for tracking insights and model interactions
- Assistant-style route support
- React frontend for user interaction
- Model training notebook for reproducibility
- Pretrained model and scaler artifacts included

## Tech Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- PostgreSQL-ready configuration
- scikit-learn
- NLTK
- JWT authentication
- Python-multipart support

### Frontend
- React
- TypeScript
- Vite
- React Router
- Recharts
- Lucide icons

### Data Science
- Jupyter Notebook
- pandas
- scikit-learn
- NLP preprocessing
- TF-IDF vectorization

## Project Structure

```text
Movie_review_sentiment_analyser/
├── app.py                           # Lightweight Streamlit-style prototype
├── Movie_Review.csv                # Movie review dataset
├── Movie_review_Model_Creation.ipynb # Notebook for model creation
├── model.pkl                       # Trained sentiment model
├── scaler.pkl                      # Saved scaler for preprocessing
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── run.py
│   ├── .python-version
│   ├── tests/
│   └── app/
│       ├── __init__.py
│       ├── config.py
│       ├── database.py
│       ├── main.py
│       ├── ml/
│       │   ├── __init__.py
│       │   ├── explainability.py
│       │   ├── model_manager.py
│       │   └── nlp_helpers.py
│       ├── models/
│       ├── repositories/
│       ├── routers/
│       │   ├── assistant.py
│       │   ├── auth.py
│       │   ├── dashboard.py
│       │   ├── deps.py
│       │   ├── feedback.py
│       │   ├── predictions.py
│       │   └── users.py
│       ├── schemas/
│       ├── services/
│       └── utils/
├── frontend/
│   ├── README.md
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── public/
│   └── src/
│       ├── App.css
│       ├── App.tsx
│       ├── config.ts
│       ├── index.css
│       ├── main.tsx
│       ├── assets/
│       ├── components/
│       ├── context/
│       └── pages/
└── .gitignore
```

## Dataset

The repository includes:

- `Movie_Review.csv` — the review dataset used for model training
- `Movie_review_Model_Creation.ipynb` — notebook used to build and evaluate the sentiment model

This dataset is suitable for binary sentiment classification and is used to train a model that distinguishes between positive and negative reviews.

## Model Details

The project uses a typical NLP pipeline based on:

- Text cleaning and normalization
- TF-IDF vectorization
- Logistic Regression classification

The saved model artifacts included in the repo are:

- `model.pkl`
- `scaler.pkl`

The root `app.py` file is a simple local prototype that loads the model and allows a user to enter a review for prediction.

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Python 3.10+
- Node.js 18+
- npm or yarn
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/MohamedJaseen/Movie_review_sentiment_analyser.git
cd Movie_review_sentiment_analyser
```

### 2. Backend Setup

```bash
python -m venv .venv
source .venv/bin/activate      # Linux/macOS
# .venv\Scripts\activate       # Windows
pip install -r backend/requirements.txt
```

Then run the API:

```bash
python backend/run.py
```

The backend will start on:

- `http://localhost:8000`
- API docs: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend should run on:

- `http://localhost:5173`

## Running the Prototype

If you want to run the simple prototype that uses the saved model directly:

```bash
python app.py
```

This is useful for quick local testing without the full frontend/backend application.

## API Overview

The backend exposes multiple API modules, including:

- Authentication routes
- Prediction routes
- User routes
- Feedback routes
- Dashboard analytics routes
- Assistant routes

The main FastAPI app is initialized in:

- `backend/app/main.py`

You can browse the generated OpenAPI docs at:

```text
http://localhost:8000/docs
```

## Environment Configuration

The backend uses configuration values from the app configuration layer and can support environment-based settings for deployments. If you are deploying to a hosted environment, review the configuration files in:

- `backend/app/config.py`
- `backend/app/database.py`

You may need to set values such as:

- database URL
- JWT secret
- app environment
- host/port settings

## Docker

The backend includes a Dockerfile for containerized deployment:

```bash
cd backend
docker build -t movie-review-sentiment .
docker run -p 8000:8000 movie-review-sentiment
```

## Usage

1. Start the backend
2. Start the frontend
3. Open the frontend in your browser
4. Enter a review text
5. Click predict to see whether the review is classified as positive or negative

## Deployment Notes

This project is structured to support a modern deployment architecture:

- Backend API deployed as a Python service
- Frontend deployed as a static React app or Vite build
- Machine learning artifacts stored with the application
- Optional database service for user/auth/feedback storage

## Contributing

Contributions are welcome. If you would like to improve the project:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Open a pull request

## License

This repository currently does not include a license file. If you plan to distribute or publish the project publicly, consider adding an appropriate open-source license such as MIT or Apache 2.0.

## Acknowledgements

This project is a practical example of building an end-to-end sentiment analysis system using:

- NLP techniques
- machine learning
- backend API services
- frontend user interfaces
- model serialization and deployment patterns

## Contact

For questions or collaboration, contact the repository owner via GitHub:

- https://github.com/MohamedJaseen

## Summary

This project is a complete movie review sentiment analysis application that demonstrates how to move from data preparation and model training to a usable, interactive web application. It is suitable for learning, portfolio projects, and extension into production-grade AI services.
