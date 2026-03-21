# All Available Functions (including those outside this environment)

## Gmail Functions
- **gmail_send** – Send an email via Gmail.
- **gmail_get** – Get an email by ID.
- **gmail_list** – List emails with optional filters.
- **gmail_search** – Search emails using Gmail search syntax.
- **gmail_reply** – Reply to an email.
- **gmail_draft_create** – Create an email draft.
- **gmail_draft_send** – Send an existing draft.
- **gmail_labels_list** – List all Gmail labels.
- **gmail_apply_label** – Apply label(s) to message(s).
- **gmail_remove_label** – Remove label(s) from message(s).
- **gmail_delete_label** – Delete a user‑created label.
- **gmail_search_advanced** – Advanced email search with multiple criteria.
- **gmail_mark_read** – Mark message(s) as read.
- **gmail_mark_unread** – Mark message(s) as unread.
- **gmail_archive** – Archive message(s) – removes from INBOX.
- **gmail_unarchive** – Move message(s) back to INBOX.
- **gmail_trash** – Move message(s) to trash.
- **gmail_untrash** – Restore message(s) from trash.
- **gmail_star** – Star message(s).
- **gmail_unstar** – Remove star from message(s).
- **gmail_mark_important** – Mark message(s) as important.
- **gmail_create_filter** – Create an email filter with criteria and actions.
- **gmail_list_filters** – List all email filters.
- **gmail_delete_filter** – Delete an email filter.

## Calendar Functions
- **calendar_event_create** – Create a calendar event.
- **calendar_event_get** – Get calendar event details.
- **calendar_event_list** – List upcoming calendar events.
- **calendar_event_update** – Update a calendar event.
- **calendar_event_delete** – Delete a calendar event.
- **calendar_freebusy_query** – Query free/busy information for calendars.

## Sheets Functions
- **sheets_create** – Create a new spreadsheet.
- **sheets_read** – Read data from a spreadsheet.
- **sheets_write** – Write data to a spreadsheet.
- **sheets_append** – Append rows to a spreadsheet.
- **sheets_clear** – Clear data from a spreadsheet range.
- **sheets_batch_update** – Execute batch updates on a spreadsheet (formatting, adding sheets, etc.).
- **sheets_get_metadata** – Get spreadsheet metadata (sheets, properties, etc.).
- **sheets_add_sheet** – Add a new sheet to an existing spreadsheet.
- **sheets_insert_formula** – Insert a formula into a cell with optional number formatting.
- **sheets_insert_formulas_batch** – Insert multiple formulas efficiently in batch.
- **sheets_sort_range** – Sort a range by specified column.
- **sheets_create_filter** – Create a filter view on a range.
- **sheets_create_chart** – Create a chart on the sheet.
- **sheets_conditional_format** – Apply conditional formatting rules to a range.
- **sheets_color_scale** – Apply color scale (gradient) conditional formatting.
- **sheets_create_named_range** – Create a named range for easier formula references.
- **sheets_add_validation** – Add data validation to cells (dropdowns, number ranges, etc.).
- **sheets_protect_range** – Protect a range from editing.

## Docs Functions
- **docs_create** – Create a new Google Doc.
- **docs_get** – Get document content.
- **docs_append** – Append text to the end of a document.
- **docs_insert** – Insert text at a specific position in the document.
- **docs_replace** – Find and replace text in a document.
- **docs_delete_range** – Delete a range of content from the document.
- **docs_format_text** – Format text in a document.
- **docs_batch_update** – Execute batch updates on a document.
- **docs_create_formatted** – Create a Google Doc with markdown‑formatted content.
- **docs_append_formatted** – Append markdown‑formatted content to a document.

## Drive Functions
- **drive_upload** – Upload a file to Google Drive.
- **drive_download** – Download a file from Google Drive.
- **drive_search** – Search for files in Google Drive.
- **drive_list** – List files in a folder.
- **drive_get** – Get file metadata.
- **drive_move** – Move a file to a different folder.
- **drive_delete** – Delete a file (move to trash).
- **drive_create_folder** – Create a new folder.
- **drive_share** – Share a file with a user.
- **drive_copy** – Create a copy of a file.
- **drive_get_folder_path** – Get the breadcrumb path for a folder.
- **drive_get_folder_info** – Get detailed folder information including file count and size.
- **drive_trash** – Move file to trash or permanently delete.
- **drive_restore** – Restore a file from trash.
- **drive_list_trash** – List files in trash.
- **drive_search_advanced** – Advanced search with multiple filters.

## Contacts Functions
- **contacts_list** – List contacts from Google Contacts.
- **contacts_search** – Search contacts by name, email, or other fields.
- **contacts_get** – Get a specific contact by resource name.
- **contacts_create** – Create a new contact.
- **contacts_update** – Update an existing contact.
- **contacts_delete** – Delete a contact.
- **contacts_get_by_email** – Find a contact by email address.

## Cron (CoPaw) Functions
- **cron** – Manage scheduled tasks (list, create, pause, resume, delete, run).

## Browser Automation (Playwright) Functions
- **browser_use** – Core actions (start, open, click, type, snapshot, etc.).
- **browser_visible** – Launch a headed (visible) browser window.
- **browser_click, browser_type, browser_hover, browser_wait_for, browser_screenshot, browser_snapshot, browser_evaluate, browser_press_key, browser_drag, browser_select_option, browser_fill_form, browser_file_upload, browser_console_messages, browser_network_requests, browser_handle_dialog, browser_tabs, browser_close, browser_resize** – Various interactions with a web page.

## System / Utility Functions
- **execute_shell_command** – Run a shell command.
- **read_file / write_file / edit_file** – File I/O.
- **desktop_screenshot** – Capture the desktop.
- **send_file_to_user** – Send a file to the user.
- **get_current_time** – Get current system time.
- **memory_search** – Search MEMORY.md and daily notes.
- **google_search** – Perform a Google search via Serper API.
- **scrape** – Scrape a webpage for text/markdown.
- **tavily_search / tavily_extract / tavily_crawl / tavily_map / tavily_research** – Advanced web research tools.
- **browser_install** – Install the browser if missing.

---
*This document lists every function that the assistant can invoke, regardless of whether the underlying API is currently available in the runtime environment.*
