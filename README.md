# New-era

**[Open Ledgerly finance tracker](https://shruti-bhatia-cell.github.io/New-era/ledgerly/)** · [Open Daydot](https://shruti-bhatia-cell.github.io/New-era/)

## Ledgerly

Track expenses, subscription schedules, and invoices in your browser. The preview shows fictional transactions.

[![Ledgerly dashboard with fictional expense categories and recurring charges](ledgerly/preview.png)](https://shruti-bhatia-cell.github.io/New-era/ledgerly/)

[Read the Ledgerly guide](ledgerly/README.md)

## Daydot

**[Open Daydot in your browser](https://shruti-bhatia-cell.github.io/New-era/)**

Daydot is a notebook-style to-do list with daily task history. Use the calendar to browse earlier lists. Unfinished tasks carry forward automatically. Tasks and sound preferences are saved in your browser.

### Run locally

You’ll need Git and Python 3. Clone the repository and start the server from the project folder.

```sh
git clone https://github.com/Shruti-Bhatia-cell/New-era.git
cd New-era
python -m http.server 8000 --bind 127.0.0.1
```

If your system uses `python3` or `py`, substitute that for `python`.

Once the server is running, [open Daydot on localhost](http://localhost:8000/index.html). The link opens the copy served from your own computer. Press **Ctrl+C** in the terminal to stop the server.
