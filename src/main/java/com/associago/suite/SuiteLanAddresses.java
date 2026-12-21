package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The addresses the suite accepts on the local network (contract INT2): private ranges only (10/8, 172.16/12,
 * 192.168/16, 169.254/16, fc00::/7, fe80::/10), never public ones nor 100.64/10. A {@code .local} name is resolved at
 * every connection and every address it gives must be private. The tests of the channel also accept this computer's
 * loopback ({@code associago.suite.lan.loopback-for-tests}), which is never set in use.
 */
@Component
public class SuiteLanAddresses {

    /** How a host name becomes addresses; the tests replace it. */
    interface Resolver {
        InetAddress[] resolve(String host) throws UnknownHostException;
    }

    private final boolean loopback;
    private final Resolver resolver;

    @Autowired
    public SuiteLanAddresses(@Value("${associago.suite.lan.loopback-for-tests:false}") boolean loopback) {
        this(loopback, InetAddress::getAllByName);
    }

    SuiteLanAddresses(boolean loopback, Resolver resolver) {
        this.loopback = loopback;
        this.resolver = resolver;
    }

    boolean allowed(InetAddress address) {
        return isPrivate(address) || (loopback && address.isLoopbackAddress());
    }

    static boolean isPrivate(InetAddress address) {
        byte[] bytes = address.getAddress();
        int first = bytes[0] & 0xff;
        int second = bytes[1] & 0xff;
        if (address instanceof Inet4Address) {
            return first == 10 || (first == 172 && second >= 16 && second <= 31) || (first == 192 && second == 168)
                    || (first == 169 && second == 254);
        }
        if (address instanceof Inet6Address) {
            return (first & 0xfe) == 0xfc || (first == 0xfe && (second & 0xc0) == 0x80);
        }
        return false;
    }

    /** Whether the address is meant for the local network (https) rather than this computer (http). */
    static boolean isLan(String raw) {
        return raw != null && raw.strip().toLowerCase(Locale.ROOT).startsWith("https:");
    }

    /**
     * The other app's address on the local network, {@code https://<host>:<port>/api/suite/v1}, checked now; a
     * localized error otherwise.
     */
    String require(String raw) {
        if (raw == null || raw.isBlank() || raw.length() > 255) {
            throw new LocalizedException("suite.addressInvalid");
        }
        URI uri;
        try {
            uri = new URI(raw.strip());
        } catch (URISyntaxException e) {
            throw new LocalizedException("suite.addressInvalid");
        }
        String path = uri.getPath() == null ? "" : uri.getPath().replaceAll("/+$", "");
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getPort() < 1
                || uri.getRawUserInfo() != null || uri.getRawQuery() != null || uri.getRawFragment() != null
                || !(path.isEmpty() || SuiteAddress.PATH.equals(path))) {
            throw new LocalizedException("suite.addressNotLocal");
        }
        resolve(uri.getHost());
        return "https://" + uri.getHost().toLowerCase(Locale.ROOT) + ":" + uri.getPort() + SuiteAddress.PATH;
    }

    /** The addresses of a host the suite may reach: a private literal, or a {@code .local} name whose addresses are all private. */
    List<InetAddress> resolve(String host) {
        String bare = host.startsWith("[") && host.endsWith("]") ? host.substring(1, host.length() - 1) : host;
        boolean literal = bare.contains(":") || bare.matches("^[0-9.]+$");
        if (!literal && !bare.toLowerCase(Locale.ROOT).endsWith(".local")) {
            throw new LocalizedException("suite.addressNotLocal");
        }
        List<InetAddress> addresses;
        try {
            addresses = List.of(resolver.resolve(bare));
        } catch (UnknownHostException e) {
            throw new LocalizedException("suite.nameUnresolved");
        }
        if (addresses.isEmpty() || !addresses.stream().allMatch(this::allowed)) {
            throw new LocalizedException("suite.addressNotLocal");
        }
        return addresses;
    }

    /** The private addresses of this computer's network interfaces that are up, to listen on. */
    List<String> candidates() {
        List<String> out = new ArrayList<>();
        if (loopback) {
            out.add("127.0.0.1");
        }
        try {
            for (NetworkInterface face : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!face.isUp() || face.isLoopback()) {
                    continue;
                }
                for (InetAddress address : Collections.list(face.getInetAddresses())) {
                    if (isPrivate(address)) {
                        out.add(literal(address));
                    }
                }
            }
        } catch (SocketException e) {
            return out;
        }
        Collections.sort(out);
        return out;
    }

    /** The text of an address as written in a URL host, without the scope of a link-local IPv6 address. */
    static String literal(InetAddress address) {
        String text = address.getHostAddress();
        int scope = text.indexOf('%');
        return scope < 0 ? text : text.substring(0, scope);
    }

    static String host(String literal) {
        return literal.contains(":") ? "[" + literal + "]" : literal;
    }
}
