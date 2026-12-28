FROM python:3.10-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -u 10001 -m lab
COPY . .
RUN mkdir -p sessions && chown lab sessions
USER lab
EXPOSE 7860
CMD ["python","-m","uvicorn","server:app","--host","0.0.0.0","--port","7860","--workers","1","--limit-concurrency","24","--no-access-log"]
