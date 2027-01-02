package main

import (
	"log"
	"net/http"
	"os"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

type Config struct {
	SMTPHost string
	SMTPPort string
	From     string
}

var sendDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
	Name: "mailer_send_duration_seconds",
	Help: "Time to handle a /send request, by status code and method.",
}, []string{"code", "method"})

func loadConfig() Config {
	return Config{
		SMTPHost: os.Getenv("SMTP_HOST"),
		SMTPPort: os.Getenv("SMTP_PORT"),
		From:     os.Getenv("MAIL_FROM"),
	}
}

func newRouter(server *Server) http.Handler {
	router := http.NewServeMux()
	router.HandleFunc("GET /health", server.health)
	router.Handle("POST /send", promhttp.InstrumentHandlerDuration(sendDuration, http.HandlerFunc(server.sendEmail)))
	return router
}

func main() {
	go func() {
		log.Fatal(http.ListenAndServe(":9100", promhttp.Handler()))
	}()

	log.Println("mailer listens on :8080, metrics on :9100")
	log.Fatal(http.ListenAndServe(":8080", newRouter(&Server{config: loadConfig()})))
}
