FROM python:3.12-slim

# Nao gerar .pyc e mostrar os logs na hora, sem buffer.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Usuario comum, sem privilegio de root dentro do container.
RUN adduser --disabled-password --gecos "" fixai && chown -R fixai:fixai /app
USER fixai

EXPOSE 8000

# Em desenvolvimento o docker-compose troca este comando pelo
# runserver; aqui fica o servidor de producao.
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000"]
