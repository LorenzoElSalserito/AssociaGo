package com.associago.shared.tenant;

import jakarta.persistence.EntityManagerFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.hibernate.event.service.spi.EventListenerRegistry;
import org.hibernate.event.spi.EventType;
import org.hibernate.event.spi.PostLoadEvent;
import org.hibernate.event.spi.PostLoadEventListener;
import org.hibernate.event.spi.PreDeleteEvent;
import org.hibernate.event.spi.PreDeleteEventListener;
import org.hibernate.event.spi.PreInsertEvent;
import org.hibernate.event.spi.PreInsertEventListener;
import org.hibernate.event.spi.PreUpdateEvent;
import org.hibernate.event.spi.PreUpdateEventListener;
import org.hibernate.persister.entity.EntityPersister;
import org.springframework.stereotype.Component;

import java.util.Set;

/**
 * One guard for every entity that belongs to an association (BACKEND_SCHEMA
 * S-05, backlog B-08). When a request names its association in
 * {@code X-Association-Id}, reading or writing a row of another association
 * answers 404, as if the row did not exist. Requests without the header
 * (login, setup, internal jobs) are not affected.
 * <p>
 * The audit log and system notifications are written on behalf of the
 * system, so only their reads are guarded.
 */
@Component
public class TenantGuardListener implements PostLoadEventListener, PreInsertEventListener,
        PreUpdateEventListener, PreDeleteEventListener {

    private static final String PROPERTY = "associationId";
    // Memberships name their association through a relation (ADR-015).
    private static final String RELATION = "association";
    private static final Set<String> SYSTEM_WRITES = Set.of(
            "com.associago.compliance.AuditEntry", "com.associago.notification.Notification");

    private final AssociationScope scope;

    public TenantGuardListener(EntityManagerFactory emf, AssociationScope scope) {
        this.scope = scope;
        SessionFactoryImplementor factory = emf.unwrap(SessionFactoryImplementor.class);
        EventListenerRegistry registry = factory.getServiceRegistry().getService(EventListenerRegistry.class);
        registry.appendListeners(EventType.POST_LOAD, this);
        registry.appendListeners(EventType.PRE_INSERT, this);
        registry.appendListeners(EventType.PRE_UPDATE, this);
        registry.appendListeners(EventType.PRE_DELETE, this);
    }

    @Override
    public void onPostLoad(PostLoadEvent event) {
        check(event.getPersister(), event.getEntity(), false);
    }

    @Override
    public boolean onPreInsert(PreInsertEvent event) {
        check(event.getPersister(), event.getEntity(), true);
        return false;
    }

    @Override
    public boolean onPreUpdate(PreUpdateEvent event) {
        check(event.getPersister(), event.getEntity(), true);
        return false;
    }

    @Override
    public boolean onPreDelete(PreDeleteEvent event) {
        check(event.getPersister(), event.getEntity(), true);
        return false;
    }

    private void check(EntityPersister persister, Object entity, boolean write) {
        if (write && SYSTEM_WRITES.contains(persister.getEntityName())) {
            return;
        }
        boolean byId = persister.getEntityMetamodel().getPropertyIndexOrNull(PROPERTY) != null;
        boolean byRelation = !byId && persister.getEntityMetamodel().getPropertyIndexOrNull(RELATION) != null;
        if (!byId && !byRelation) {
            return;
        }
        Long active = scope.current();
        if (active == null) {
            return;
        }
        Object owner = byId ? persister.getPropertyValue(entity, PROPERTY)
                : associationId(persister.getPropertyValue(entity, RELATION));
        if (owner instanceof Number number && number.longValue() != active) {
            throw new ForeignAssociationException();
        }
    }

    private static Object associationId(Object association) {
        return association instanceof com.associago.association.Association a ? a.getId() : null;
    }
}
