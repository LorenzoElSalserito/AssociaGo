"use strict";

/** What an AI assistant can do in AssociaGo: every tool with the permission it needs and the local API request it makes. */

const object = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
const DAY = "^\\d{4}-\\d{2}-\\d{2}$";
const MOMENT = "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(:\\d{2})?$";
const day = (description) => ({ type: "string", pattern: DAY, description: `${description}, as YYYY-MM-DD` });
const moment = (description) => ({ type: "string", pattern: MOMENT, description: `${description}, local time as YYYY-MM-DDTHH:MM` });
const YEAR = { year: { type: "integer", minimum: 1900, maximum: 2200, description: "Calendar year; this year when left out" } };
const list = (statuses) => object({
    from: day("First day; the rows then come oldest first, otherwise newest first"),
    to: day("Last day"),
    status: { type: "string", enum: statuses, description: "Only the rows in this state" },
    limit: { type: "integer", minimum: 1, maximum: 100, description: "How many rows at most; 50 when left out. total says how many there are" },
});
const query = (route) => (a) => ({ method: "GET", path: route, query: a });

const TOOLS = [
    {
        name: "get_association_summary", title: "Association profile", scope: "association:read", readOnly: true,
        description: "Name, legal type, town and founding date of the association. With the people permission also its officers and contacts.",
        inputSchema: object({}), request: query("/association"),
    },
    {
        name: "list_activities", title: "List activities", scope: "activities:read", readOnly: true,
        description: "Courses and other activities with dates, times, place, places available and cost.",
        inputSchema: list(["ACTIVE", "INACTIVE"]), request: query("/activities"),
    },
    {
        name: "list_events", title: "List events", scope: "activities:read", readOnly: true,
        description: "Events with start, end, place, state and cost. For what comes next give today as from.",
        inputSchema: list(["DRAFT", "PLANNED", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]), request: query("/events"),
    },
    {
        name: "list_deadlines", title: "List deadlines", scope: "governance:read", readOnly: true,
        description: "The association's legal and administrative deadlines with due date and state.",
        inputSchema: list(["pending", "completed"]), request: query("/deadlines"),
    },
    {
        name: "list_assemblies", title: "List assemblies", scope: "governance:read", readOnly: true,
        description: "Members' assemblies with date, place, state and quorums. Votes and attendance are never given.",
        inputSchema: list(["DRAFT", "CALLED", "IN_PROGRESS", "CLOSED", "CANCELLED"]), request: query("/assemblies"),
    },
    {
        name: "get_financial_summary", title: "Income and expenses of a year", scope: "finance:read", readOnly: true,
        description: "Total income, expenses and result of a calendar year and of the one before it. Single movements are never given.",
        inputSchema: object(YEAR), request: query("/finance/summary"),
    },
    {
        name: "get_budget_comparison", title: "Budget against actual figures", scope: "finance:read", readOnly: true,
        description: "Each line of a year's budget with the budgeted amount, the recorded one and the difference. No lines when the year has no budget.",
        inputSchema: object(YEAR), request: query("/finance/budget"),
    },
    {
        name: "get_membership_stats", title: "Membership figures", scope: "members:read", readOnly: true,
        description: "How many members there are, how many are active, how many joined in the year and how many have left. Counts only, never people.",
        inputSchema: object(YEAR), request: query("/members/stats"),
    },
    {
        name: "create_event", title: "Create a draft event", scope: "activities:write", readOnly: false,
        description: "Adds an event in the draft state: a person checks it in AssociaGo and confirms it.",
        inputSchema: object({
            name: { type: "string", maxLength: 200, description: "Name of the event" },
            start: moment("Start"),
            end: moment("End"),
            location: { type: "string", maxLength: 255, description: "Place" },
            type: { type: "string", enum: ["MEETING", "PARTY", "FUNDRAISER", "CONGRESS", "CONFERENCE", "OTHER"], description: "Kind of event" },
            description: { type: "string", maxLength: 10_000, description: "What the event is about" },
            maxParticipants: { type: "integer", minimum: 1, description: "Places available" },
        }, ["name", "start"]),
        request: (a) => ({ method: "POST", path: "/events", body: a }),
    },
    {
        name: "create_deadline", title: "Create a deadline", scope: "governance:write", readOnly: false,
        description: "Adds an open deadline of the association, with a reminder.",
        inputSchema: object({
            title: { type: "string", maxLength: 200, description: "What has to be done" },
            dueDate: day("Due date"),
            category: { type: "string", enum: ["fiscal", "legal", "governance", "insurance", "other"], description: "Category" },
            description: { type: "string", maxLength: 10_000, description: "Details" },
            reminderDays: { type: "integer", minimum: 0, maximum: 365, description: "Days before the due date to remind; 30 when left out" },
        }, ["title", "dueDate"]),
        request: (a) => ({ method: "POST", path: "/deadlines", body: a }),
    },
    {
        name: "draft_communication", title: "Draft a message to members", scope: "governance:write", readOnly: false,
        description: "Saves a message as a draft. It is never sent: a person opens it in AssociaGo, chooses who receives it and sends it.",
        inputSchema: object({
            subject: { type: "string", maxLength: 200, description: "Subject" },
            text: { type: "string", maxLength: 50_000, description: "Plain text; an empty line starts a new paragraph" },
            purpose: { type: "string", enum: ["INSTITUTIONAL", "INFORMATIONAL"], description: "INSTITUTIONAL for notices about membership and the life of the association, INFORMATIONAL for news and promotion, which reach only who agreed; INSTITUTIONAL when left out" },
        }, ["subject", "text"]),
        request: (a) => ({ method: "POST", path: "/communications", body: a }),
    },
];

module.exports = { TOOLS };
