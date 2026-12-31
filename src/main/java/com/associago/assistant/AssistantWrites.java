package com.associago.assistant;

import com.associago.assistant.dto.LocalApiDTO.Created;
import com.associago.assistant.dto.LocalApiDTO.NewDeadline;
import com.associago.assistant.dto.LocalApiDTO.NewDraft;
import com.associago.assistant.dto.LocalApiDTO.NewEvent;
import com.associago.association.AssociationDeadline;
import com.associago.association.AssociationDeadlineService;
import com.associago.communication.Communication;
import com.associago.communication.CommunicationService;
import com.associago.event.Event;
import com.associago.event.EventService;
import com.associago.shared.i18n.LocalizedException;
import java.util.Arrays;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

/**
 * What an assistant can add (TRD-AIA-009): events and messages always as drafts, and open deadlines. Nothing here
 * changes, deletes, publishes or sends.
 */
@Service
@Transactional
public class AssistantWrites {

    private final EventService events;
    private final AssociationDeadlineService deadlines;
    private final CommunicationService communications;

    public AssistantWrites(EventService events, AssociationDeadlineService deadlines, CommunicationService communications) {
        this.events = events;
        this.deadlines = deadlines;
        this.communications = communications;
    }

    public Created event(AssistantCaller caller, NewEvent dto) {
        if (dto.end() != null && dto.end().isBefore(dto.start())) {
            throw new LocalizedException("assistant.endBeforeStart");
        }
        Event event = new Event();
        event.setAssociationId(caller.account().associationId());
        event.setName(dto.name().trim());
        event.setStartDatetime(dto.start());
        event.setEndDatetime(dto.end());
        event.setLocation(dto.location());
        event.setType(dto.type());
        event.setDescription(dto.description());
        event.setMaxParticipants(dto.maxParticipants());
        event.setIsPublic(false);
        event.setStatus("DRAFT");
        Event saved = events.createEvent(event);
        return new Created(saved.getId(), saved.getName(), saved.getStatus());
    }

    public Created deadline(AssistantCaller caller, NewDeadline dto) {
        AssociationDeadline deadline = new AssociationDeadline();
        deadline.setAssociationId(caller.account().associationId());
        deadline.setTitle(dto.title().trim());
        deadline.setDueDate(dto.dueDate());
        deadline.setCategory(dto.category());
        deadline.setDescription(dto.description());
        if (dto.reminderDays() != null) {
            deadline.setReminderDays(dto.reminderDays());
        }
        AssociationDeadline saved = deadlines.create(deadline);
        return new Created(saved.getId(), saved.getTitle(), saved.getStatus());
    }

    /** The recipients stay to be chosen: a person opens the draft, checks it and sends it. */
    public Created draft(AssistantCaller caller, NewDraft dto) {
        Communication draft = new Communication();
        draft.setAssociationId(caller.account().associationId());
        draft.setSubject(dto.subject().trim());
        draft.setBodyText(dto.text());
        draft.setBodyHtml(html(dto.text()));
        draft.setPurpose(dto.purpose());
        draft.setStatus("DRAFT");
        Communication saved = communications.create(draft);
        return new Created(saved.getId(), saved.getSubject(), saved.getStatus());
    }

    /** Plain text as the editor of messages writes it: a paragraph for each block, every tag escaped. */
    private static String html(String text) {
        return Arrays.stream(text.strip().split("\\R\\s*\\R")).filter(block -> !block.isBlank())
                .map(block -> "<p>" + HtmlUtils.htmlEscape(block.strip(), "UTF-8").replaceAll("\\R", "<br>") + "</p>")
                .collect(Collectors.joining());
    }
}
