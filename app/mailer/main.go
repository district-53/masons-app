package main

import (
	"log"
	"net/http"
	"os"
)

type Config struct {
	SMTPHost string
	SMTPPort string
	From     string
}

func main() {
	config := Config{
		SMTPHost: os.Getenv("SMTP_HOST"),
		SMTPPort: os.Getenv("SMTP_PORT"),
		From:     os.Getenv("MAIL_FROM"),
	}
	server := &Server{config: config}

	http.HandleFunc("GET /health", server.health)
	http.HandleFunc("POST /send", server.sendEmail)

	log.Println("mailer listens on :8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
