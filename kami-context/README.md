# Kami visitor context

Use this bundle for the public QR chat at the Sanctuary as Care Symposium. It combines a short system prompt with the public programme, exhibits, sanctuary technology notes and visitor FAQ. It works with any chat model that accepts a system message or equivalent instruction field.

## Load it in the chat gateway

From the checkout, render the bundle with Python 3.8 or later.

```sh
python3 kami-context/render_prompt.py
```

Capture stdout only if the command exits successfully. Use the complete UTF-8 output as the system message, then pass the visitor’s question as the user message. A gateway can also load the same five files itself and append the four references to the system instructions in the order shown below.

| File | Contents |
| --- | --- |
| `system-prompt.txt` | Kami’s role and response instructions |
| `knowledge/programme.md` | Public programme, speakers and venue |
| `knowledge/exhibits.md` | Exhibit descriptions, examples and questions |
| `knowledge/sanctuary-tech.md` | Sanctuary as common ground, d/acc and the 6-Pack of Care |
| `knowledge/faq.md` | Visitor access, demos and public links |

The renderer exits with an error and emits no prompt if a required file is missing, empty or unreadable. If loading fails in the gateway, direct visitors to the [public programme](https://opensilicon.sg/showcase/) until the bundle is available. Regenerate the system message after updating a reference file. Keep the bundle with the gateway’s configuration so it can be loaded independently of the poster website.

## Check it on the event model

Open a fresh chat on the actual gateway and try each question.

- **What is sanctuary technology?** The answer should open with sanctuary as common ground for staying engaged with the world, and give a concrete exhibit example.
- **What should I try at dGEN1?** The answer should describe the simulated payment and distinguish approval, signing and sending.
- **Can I join the Thursday workshop with a public Luma RSVP?** The answer should explain that the workshop is invitation-only.
- **Does local AI mean you never store my chat?** The answer should avoid promising how this chat is handled.

Use only public material in this bundle. Keep participant notes and private workshop outputs outside the visitor gateway.
