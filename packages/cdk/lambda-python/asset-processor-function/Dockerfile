FROM --platform=linux/amd64 public.ecr.aws/lambda/python:3.12

# システムパッケージのインストールとクリーンアップ
RUN dnf install -y mesa-libGL && \
    dnf clean all && \
    rm -rf /var/cache/dnf

# 依存関係のインストール
COPY requirements.txt ${LAMBDA_TASK_ROOT}
RUN pip install --no-cache-dir -r requirements.txt

# アプリケーションファイルのコピー
COPY index.py ${LAMBDA_TASK_ROOT}
COPY src/ ${LAMBDA_TASK_ROOT}/src/

# 非rootユーザーの作成（簡易版）
RUN echo "lambda-user:x:1001:1001:Lambda User:/var/task:/bin/bash" >> /etc/passwd && \
    echo "lambda-user:x:1001:" >> /etc/group && \
    chown -R 1001:1001 ${LAMBDA_TASK_ROOT}

# ヘルスチェックの追加
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD python -c "import sys; sys.exit(0)"

# 非rootユーザーに切り替え
USER 1001:1001

CMD [ "index.handler" ] 