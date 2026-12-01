# Ticket log

One section per ticket in `TICKETS.md`. Write what you did, link to your evidence in `evidence/ticket-N/`, and keep it short.

# Part 1

## 1. Go live

### What I did

### Evidence

### What went wrong and how I solved it

## 2. Database password leaked

### What I did

### Evidence

### What went wrong and how I solved it

## 3. Pod keeps crashing

### What I did

### Evidence

### What went wrong and how I solved it

# Part 2

## 4. Replace the queue

### What I did

### Evidence

### What went wrong and how I solved it

### Answers to the ticket's questions

> In the old design, QFApp could not simply run several replicas, because socket.io's HTTP long-polling needs all requests of one connection to reach the same QFApp pod. Why does that problem not appear in your design?

## 5. One entry point

### What I did

### Evidence

### What went wrong and how I solved it

### Answers to the ticket's questions

> What would the browser require if the page and the API were served from different origins?

## 6. Scale and compare

### What I did

### Evidence

### What went wrong and how I solved it

### Answers to the ticket's questions

> Which design would you recommend to the client, and what in your measurements supports that?

## 7. Split the texts

### What I did

### Evidence

### What went wrong and how I solved it

### Answers to the ticket's questions

> Did spreading the search help, measured under the same load as in ticket 6? Explain.

> How did you spread the work, and what is one alternative you considered?
