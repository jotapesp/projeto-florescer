from fastapi import FastAPI

app = FastAPI(
    title="Florescer do Amanhã API",
    description="Backend para monitoramento do plantio de árvores",
    version="0.1.0"
)

@app.get("/")
def read_root():
    return {"status": "online", "projeto": "Florescer do Amanhã"}

@app.get("/api/health")
def health_check():
    return {"status": "healthy"}