package main

import (
	"encoding/json"
	"log"
	"net/http"
	"net/smtp"
)

type Server struct {
	config Config
}

func (s *Server) health(w http.ResponseWriter, r *http.Request) {
	w.Write([]byte("ok"))
}

func (s *Server) sendEmail(w http.ResponseWriter, r *http.Request) {
	var email Email
	err := json.NewDecoder(r.Body).Decode(&email)
	if err != nil {
		http.Error(w, "Send JSON with to, subject, html and text.", http.StatusBadRequest)
		return
	}

	msg, err := buildMessage(s.config.From, email)
	if err != nil {
		http.Error(w, "Could not build the email.", http.StatusInternalServerError)
		return
	}

	addr := s.config.SMTPHost + ":" + s.config.SMTPPort
	err = smtp.SendMail(addr, nil, s.config.From, []string{email.To}, msg)
	if err != nil {
		log.Printf("could not send email to %s: %v", email.To, err)
		http.Error(w, "The mail server did not accept the email.", http.StatusBadGateway)
		return
	}

	log.Printf("sent email to %s: %s", email.To, email.Subject)
	w.WriteHeader(http.StatusAccepted)
}
