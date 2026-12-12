# n8n-nodes-postqued

This is an n8n community node for [Postqued](https://postqued.com). It lets you publish and schedule social media posts, run approval workflows, upload media, read analytics and manage comments from your n8n workflows.

Postqued is a social media scheduler for TikTok, Instagram, Facebook, YouTube Shorts, X, LinkedIn, Threads, Pinterest, Bluesky, Mastodon, Discord, Slack and Telegram, with approval workflows for teams and clients.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Usage](#usage)
- [Compatibility](#compatibility)
- [Resources](#resources)
- [Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-postqued`.

In short: open **Settings > Community Nodes**, select **Install**, enter `n8n-nodes-postqued`, accept the risks and install. The **Postqued** node then appears in the nodes panel.

## Credentials

The node uses a Postqued API key.

1. Sign in to the [Postqued app](https://app.postqued.com). Your plan needs API access.
2. Open **Settings > API keys** and create a key. Keys start with `pq_`.
3. In n8n, create a **Postqued API** credential and paste the key into **API Key**.
4. Leave **Base URL** at `https://api.postqued.com`. Change it only if Postqued asked you to use another environment.

n8n tests the credential by loading the workspaces the key can use. An API key belongs to one Postqued organization and works in the workspaces of that organization that the key's owner is a member of.

## Operations

Every resource except **Workspace** asks for a **Workspace** first. Pick it from the list or paste its ID.

| Resource | Operation | What it does |
| --- | --- | --- |
| Post | Create | Publish now, schedule, or send to the network's drafts, on one or more accounts. Supports media, a different caption per account, settings per network and a validate-only mode. |
| Post | Get Many | List posts, one item per account, with filters for status, network, account and date range. |
| Post | Get | Get a post and the result for each account. |
| Post | Get Duplicate Template | Get the captions, accounts, settings and media of a post to reuse. |
| Post | Cancel | Cancel every account's copy that has not gone out yet. |
| Post | Delete | Remove a post from the calendar. |
| Post | Cancel Platform Post | Cancel one account's copy. |
| Post | Reschedule Platform Post | Move one account's copy to a new time, or post it now. |
| Post | Retry Platform Post | Send a failed copy again, now or later. |
| Post | Edit Platform Post | Change the text of a live post on networks that allow edits. |
| Post | Get Platform Post Link | Get the public URL of a published copy. |
| Approval | Create | Create a draft post for review. |
| Approval | Get Many / Get | List posts with their approval state, or get one with its revisions, comments, suggestions and delivery state. |
| Approval | Update | Save a new revision. Fields you leave out keep their current value. |
| Approval | Delete | Delete a draft. |
| Approval | Submit / Approve / Request Changes / Add Comment | Move a post through review. |
| Approval | Suggest Change / Accept Suggestion / Decline Suggestion | Suggest caption edits and resolve them. |
| Approval | Publish | Publish or schedule the current revision. Workspace admins can publish their own drafts without approval. |
| Approval | Publish Approved Revision | Publish or schedule the approved revision. |
| Approval | Get Reviewers / Invite Reviewer / Revoke Reviewer Invitation / Remove Reviewer | Manage the client reviewers of one post. |
| Client Review | Get Many / Get | Posts you were asked to review as a client. |
| Client Review | Approve / Request Changes / Add Comment / Suggest Change | Review as a client. |
| Media | Upload | Upload an image, video or PDF from an n8n binary field to the media library. |
| Media | Get Many / Get / Update / Delete / Download | Manage files in the media library. |
| Account | Get Many | List connected accounts and whether they need reconnecting. |
| Account | Get Connect Link | Create a sign-in link that connects a new social account when someone opens it. |
| Account | Connect Bluesky | Connect a Bluesky account with an app password. |
| Account | Disconnect | Disconnect an account. |
| Account | Get TikTok Creator Info, Search Instagram Audio, Look Up Instagram Account, Search LinkedIn Companies, Get Pinterest Boards, Search Mastodon Accounts | Look up the values that network settings need, such as a Pinterest board ID or Instagram audio. |
| Analytics | Get Post Metrics | Recent posts of a TikTok, Facebook, Instagram, Threads, YouTube or LinkedIn account with views, likes, comments, shares and more. |
| Analytics | Get TikTok Videos | TikTok videos with their metrics. |
| Comment | Get Many | Latest comments on recent published posts, one item per comment. |
| Comment | Create / Reply | Comment on a post or reply to a comment through the connected account. |
| Comment | Hide / Unhide / Like / Unlike / Delete | Moderate comments where the network allows it. |
| Collaborator | Get Many / Get Invitations / Invite / Update / Remove / Revoke Invitation | Manage the members of a workspace. |
| Workspace | Get Many / Create | List workspaces, or create one in the organization of the API key. |

The node can be used as a tool by the n8n AI Agent.

## Usage

### Posting with media

Upload each file with **Media: Upload**, then pass the returned `id` values (comma-separated) to **Media IDs** in **Post: Create** or **Approval: Create**. Upload accepts JPEG, PNG, WebP, GIF, MP4, WebM, QuickTime and PDF files. Postqued checks the file type and size when the upload completes.

### Settings per network

**Platform Options (JSON)** takes an object keyed by network. Postqued applies each entry to the accounts on that network:

```json
{
  "tiktok": { "privacyLevel": "PUBLIC_TO_EVERYONE", "disableComment": false },
  "instagram": { "postType": "reel" },
  "youtube": { "title": "Launch day", "visibility": "public" },
  "pinterest": { "boardId": "1234567890", "title": "Launch day" }
}
```

The fields each network accepts are listed in the [Postqued API reference](https://api.postqued.com/v2/docs). Use the **Account** lookups to find values such as Pinterest board IDs or Instagram audio.

### Idempotency

**Post: Create** sends a new idempotency key for each item on each run. Running the workflow again, or retrying a failed node, creates a new post.

### Approval versions

Approval actions apply to the current revision. The node reads the post first and sends its current revision and version, so Postqued rejects the action if someone changed the post in the meantime. To act only on a revision you already checked, set **Revision ID** and **Version** under **Options**.

### Checking for published or failed posts

Use **Post: Get Many** with the **Statuses** filter set to Published or Failed.

## Compatibility

Built with `@n8n/node-cli` 1.5.5 against `n8n-workflow` 3.5.3, using n8n nodes API version 1. The package has no runtime dependencies.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Postqued](https://postqued.com)
- [Postqued API reference](https://api.postqued.com/v2/docs)
- [Source code and issues](https://github.com/postqued/n8n-nodes-postqued)

## Version history

### 0.1.0

First release: Post, Approval, Client Review, Media, Account, Analytics, Comment, Collaborator and Workspace resources.
