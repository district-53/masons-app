#build the program
FROM golang:1.27-alpine AS build
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN go build -o /mailer .

#run it in a tiny image as a non-root user
FROM gcr.io/distroless/static-debian13:nonroot
COPY --from=build /mailer /mailer
EXPOSE 8080 9100
CMD ["/mailer"]
