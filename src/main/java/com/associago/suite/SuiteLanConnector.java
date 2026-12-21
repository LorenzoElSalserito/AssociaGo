package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.security.KeyStore;
import org.apache.catalina.LifecycleState;
import org.apache.catalina.connector.Connector;
import org.apache.catalina.startup.Tomcat;
import org.apache.coyote.http11.Http11NioProtocol;
import org.apache.tomcat.util.net.SSLHostConfig;
import org.apache.tomcat.util.net.SSLHostConfigCertificate;
import org.springframework.stereotype.Component;

/**
 * The second connector of the embedded Tomcat, for the suite on the local network (contract INT2): HTTPS with TLS 1.3
 * only, on one chosen address and port, added when the switch is turned on and removed when it is turned off. The
 * loopback connector of the app does not change.
 */
@Component
public class SuiteLanConnector {

    static final String ALIAS = "suite";
    static final String TLS = "TLSv1.3";

    private Tomcat tomcat;
    private volatile Connector connector;
    private volatile InetAddress address;

    /**
     * Whether a request came through this connector: its local port and address, as the app's own connector may use
     * the same port number on loopback.
     */
    public boolean receives(String localAddress, int localPort) {
        InetAddress bound = address;
        if (bound == null || localPort != localPort()) {
            return false;
        }
        try {
            return InetAddress.getByName(localAddress).equals(bound);
        } catch (UnknownHostException notAnAddress) {
            return true;
        }
    }

    synchronized void attach(Tomcat server) {
        this.tomcat = server;
    }

    /** The port the connector listens on, or -1 while it is off. */
    int localPort() {
        Connector running = connector;
        return running == null ? -1 : running.getLocalPort();
    }

    synchronized void start(String host, int port, KeyStore keys, String password) {
        stop();
        if (tomcat == null) {
            throw new LocalizedException("suite.notReady");
        }
        Connector next = new Connector(Http11NioProtocol.class.getName());
        next.setPort(port);
        next.setScheme("https");
        next.setSecure(true);
        next.setProperty("address", host);
        next.setProperty("SSLEnabled", "true");
        next.setProperty("maxThreads", "8");
        next.setProperty("connectionTimeout", "10000");
        SSLHostConfig tls = new SSLHostConfig();
        tls.setProtocols(TLS);
        SSLHostConfigCertificate certificate = new SSLHostConfigCertificate(tls, SSLHostConfigCertificate.Type.EC);
        certificate.setCertificateKeystore(keys);
        certificate.setCertificateKeystorePassword(password);
        certificate.setCertificateKeyAlias(ALIAS);
        tls.addCertificate(certificate);
        next.addSslHostConfig(tls);
        try {
            tomcat.getService().addConnector(next);
        } catch (RuntimeException e) {
            remove(next);
            throw new LocalizedException("suite.lanPort");
        }
        if (next.getState() != LifecycleState.STARTED || next.getLocalPort() < 1) {
            remove(next);
            throw new LocalizedException("suite.lanPort");
        }
        try {
            this.address = InetAddress.getByName(host);
        } catch (UnknownHostException e) {
            remove(next);
            throw new LocalizedException("suite.lanAddress");
        }
        connector = next;
    }

    synchronized void stop() {
        Connector running = connector;
        connector = null;
        address = null;
        if (running != null) {
            remove(running);
        }
    }

    private void remove(Connector target) {
        try {
            target.stop();
        } catch (Exception ignored) {
            // Already stopped or never started: removing it is enough.
        }
        tomcat.getService().removeConnector(target);
        try {
            target.destroy();
        } catch (Exception ignored) {
            // Nothing left to release.
        }
    }
}
