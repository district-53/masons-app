package main

import (
	"bytes"
	"io"
	"mime"
	"mime/multipart"
	"net/mail"
	"strings"
	"testing"
)

// readEmail builds an email and reads it back the way a mail client does:
// it returns the headers and the decoded parts by content type.
func readEmail(t *testing.T, email Email) (mail.Header, map[string]string) {
	t.Helper()

	raw, err := buildMessage("masons@example.com", email)
	if err != nil {
		t.Fatalf("buildMessage: %v", err)
	}
	msg, err := mail.ReadMessage(bytes.NewReader(raw))
	if err != nil {
		t.Fatalf("the email can't be read: %v", err)
	}
	mediaType, params, err := mime.ParseMediaType(msg.Header.Get("Content-Type"))
	if err != nil {
		t.Fatalf("wrong Content-Type: %v", err)
	}
	if mediaType != "multipart/alternative" {
		t.Errorf("Content-Type = %q, want multipart/alternative", mediaType)
	}

	parts := map[string]string{}
	reader := multipart.NewReader(msg.Body, params["boundary"])
	for {
		part, err := reader.NextPart()
		if err == io.EOF {
			return msg.Header, parts
		}
		if err != nil {
			t.Fatalf("can't read a part: %v", err)
		}
		content, err := io.ReadAll(part) // also decodes quoted-printable
		if err != nil {
			t.Fatalf("can't decode a part: %v", err)
		}
		contentType, _, _ := strings.Cut(part.Header.Get("Content-Type"), ";")
		parts[contentType] = string(content)
	}
}

func TestBuildMessageHeaders(t *testing.T) {
	header, _ := readEmail(t, Email{To: "anna@example.com", Subject: "Hello", Text: "Hi"})

	if got := header.Get("From"); got != "masons@example.com" {
		t.Errorf("From = %q", got)
	}
	if got := header.Get("To"); got != "anna@example.com" {
		t.Errorf("To = %q", got)
	}
	if _, err := header.Date(); err != nil {
		t.Errorf("wrong Date: %v", err)
	}
}

func TestBuildMessageSubjectWithNonEnglishLetters(t *testing.T) {
	want := "Запрошення до масонів"
	header, _ := readEmail(t, Email{To: "anna@example.com", Subject: want, Text: "Hi"})

	raw := header.Get("Subject")
	if !strings.HasPrefix(raw, "=?utf-8?q?") {
		t.Errorf("Subject is not encoded: %q", raw)
	}
	got, err := new(mime.WordDecoder).DecodeHeader(raw)
	if err != nil {
		t.Fatalf("can't decode Subject: %v", err)
	}
	if got != want {
		t.Errorf("Subject = %q, want %q", got, want)
	}
}

func TestBuildMessageParts(t *testing.T) {
	text := "Привіт, Анно!"
	html := `<p class="title">Привіт, <b>Анно</b>!</p>`

	tests := []struct {
		name  string
		email Email
		want  map[string]string
	}{
		{"text and HTML", Email{Text: text, HTML: html}, map[string]string{"text/plain": text, "text/html": html}},
		{"only text", Email{Text: text}, map[string]string{"text/plain": text}},
		{"only HTML", Email{HTML: html}, map[string]string{"text/html": html}},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			_, got := readEmail(t, test.email)
			if len(got) != len(test.want) {
				t.Errorf("got %d parts, want %d", len(got), len(test.want))
			}
			for contentType, want := range test.want {
				if got[contentType] != want {
					t.Errorf("%s = %q, want %q", contentType, got[contentType], want)
				}
			}
		})
	}
}
