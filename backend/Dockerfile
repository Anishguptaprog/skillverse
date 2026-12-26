FROM golang:1.23-alpine AS builder
WORKDIR /app
COPY go.mod ./
RUN go mod download || true
COPY . .
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -o /skillverse-server ./cmd/server

FROM alpine:3.21
WORKDIR /app
COPY --from=builder /skillverse-server /app/skillverse-server
EXPOSE 8080
USER nobody
ENTRYPOINT ["/app/skillverse-server"]
