<?php
/**
 * Plugin Name: EDD Review Request
 * Description: Tools → Ask for a review. Enter a client's email address and it sends them a short email asking for a Google review and to follow Every Day Digital on Facebook and LinkedIn.
 * Version:     1.0.0
 * Author:      Every Day Digital
 *
 * Install: copy this file to wp-content/mu-plugins/ (must-use plugins load
 * automatically). It stands alone and needs no wp-config settings.
 *
 * How it works
 * - Tools → Ask for a review: the client's email address, and optionally their
 *   first name and a personal note. The page shows a preview of the email.
 * - The email goes out through WordPress's normal mail (wp_mail), so it uses
 *   whatever sends this site's other emails, e.g. an SMTP plugin. Replies go
 *   to hello@everydaydigital.co.nz.
 * - Each send is logged on the page (the last 50). Asking the same address
 *   again within 90 days needs "Send anyway" ticked, so nobody gets nagged.
 * - The review and social links are the constants at the top of the class.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class EDD_Review_Request {
	// The contact details here and in the email (phone, site, social pages)
	// match SITE in the Next.js app's lib/site.ts; change both together.

	/** Where the email's buttons go. */
	private const REVIEW_URL   = 'https://g.page/r/CXzm6lvm2OrIEBM/review';
	private const FACEBOOK_URL = 'https://www.facebook.com/everydaydigitalnz/';
	private const LINKEDIN_URL = 'https://www.linkedin.com/company/every-day-digital/';

	/** Who replies go to, and who the email is from. */
	private const REPLY_TO  = 'hello@everydaydigital.co.nz';
	private const FROM_NAME = 'Sam Muir, Every Day Digital';

	private const SUBJECT = 'Would you leave Every Day Digital a quick Google review?';

	/** Asking the same address again sooner than this needs "Send anyway". */
	private const REPEAT_DAYS = 90;
	/** How many sends the log keeps. */
	private const LOG_SIZE = 50;

	private const PAGE   = 'edd-review-request';
	private const ACTION = 'edd_review_request';
	private const LOG    = 'edd_review_requests';
	private const CAP    = 'manage_options';
	/**
	 * Carries the address from the form to the result notice, so it isn't put
	 * in the redirect URL (and from there in access logs and browser history).
	 */
	private const LAST_EMAIL = 'edd_rr_email_';

	public static function init(): void {
		add_action( 'admin_menu', array( __CLASS__, 'add_page' ) );
		add_action( 'admin_post_' . self::ACTION, array( __CLASS__, 'handle' ) );
	}

	public static function add_page(): void {
		add_management_page( 'Ask for a review', 'Ask for a review', self::CAP, self::PAGE, array( __CLASS__, 'render' ) );
	}

	/** The email body as HTML. Every value is escaped here. */
	private static function html( string $name, string $note ): string {
		$button = static function ( string $url, string $label, string $bg ): string {
			return '<a href="' . esc_url( $url ) . '" style="display:inline-block;margin:4px 8px 4px 0;padding:12px 20px;border-radius:999px;background:' . $bg . ';color:#ffffff;font-weight:600;text-decoration:none">' . esc_html( $label ) . '</a>';
		};
		$p = static function ( string $html ): string {
			return '<p style="margin:0 0 16px">' . $html . '</p>';
		};

		$greeting = '' !== $name ? 'Hi ' . esc_html( $name ) . ',' : 'Hi there,';
		$body     = $p( $greeting );
		if ( '' !== $note ) {
			$body .= $p( nl2br( esc_html( $note ) ) );
		}
		$body .= $p( 'Thanks for choosing Every Day Digital. If you’re happy with the work we’ve done for you, would you mind leaving us a quick Google review? It only takes a minute, and it really helps other New Zealand businesses find us.' );
		$body .= $p( $button( self::REVIEW_URL, 'Leave a Google review', '#1a73e8' ) );
		$body .= $p( 'We’ve also started sharing new projects and plain-English website tips on Facebook and LinkedIn. We’d love you to follow along:' );
		$body .= $p( $button( self::FACEBOOK_URL, 'Follow us on Facebook', '#1877f2' ) . $button( self::LINKEDIN_URL, 'Follow us on LinkedIn', '#0a66c2' ) );
		$body .= $p( 'Thanks so much,<br>Sam Muir<br>Every Day Digital<br><a href="tel:0211759457" style="color:#555555">021 175 9457</a> · <a href="https://everydaydigital.co.nz" style="color:#555555">everydaydigital.co.nz</a>' );

		return '<!doctype html><html><body style="margin:0;padding:24px;background:#f4f4f5">'
			. '<div style="max-width:560px;margin:0 auto;padding:28px;background:#ffffff;border-radius:12px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:16px;line-height:1.55;color:#1f2328">'
			. $body
			. '</div></body></html>';
	}

	/** The same email as plain text, for mail apps that don't show HTML. */
	private static function text( string $name, string $note ): string {
		$lines = array( '' !== $name ? "Hi {$name}," : 'Hi there,', '' );
		if ( '' !== $note ) {
			array_push( $lines, $note, '' );
		}
		array_push(
			$lines,
			'Thanks for choosing Every Day Digital. If you’re happy with the work we’ve done for you, would you mind leaving us a quick Google review? It only takes a minute, and it really helps other New Zealand businesses find us.',
			'',
			'Leave a Google review: ' . self::REVIEW_URL,
			'',
			'We’ve also started sharing new projects and plain-English website tips on Facebook and LinkedIn. We’d love you to follow along:',
			'Facebook: ' . self::FACEBOOK_URL,
			'LinkedIn: ' . self::LINKEDIN_URL,
			'',
			'Thanks so much,',
			'Sam Muir',
			'Every Day Digital',
			'021 175 9457 · everydaydigital.co.nz'
		);
		return implode( "\n", $lines );
	}

	/** The log of sends, newest first. */
	private static function log(): array {
		$log = get_option( self::LOG, array() );
		return is_array( $log ) ? $log : array();
	}

	/** When this address was last sent a request, as a timestamp, or 0. */
	private static function last_sent( string $email ): int {
		foreach ( self::log() as $entry ) {
			if ( ! empty( $entry['ok'] ) && strtolower( $entry['email'] ) === strtolower( $email ) ) {
				return (int) $entry['time'];
			}
		}
		return 0;
	}

	/** Sends one request. */
	private static function send( string $email, string $name, string $note ): bool {
		$text     = self::text( $name, $note );
		$from     = static function (): string {
			return self::FROM_NAME;
		};
		$alt_body = static function ( $phpmailer ) use ( $text ): void {
			$phpmailer->AltBody = $text; // phpcs:ignore WordPress.NamingConventions.ValidVariableName
		};
		add_filter( 'wp_mail_from_name', $from );
		add_action( 'phpmailer_init', $alt_body );
		$ok = wp_mail(
			$email,
			self::SUBJECT,
			self::html( $name, $note ),
			array(
				'Content-Type: text/html; charset=UTF-8',
				'Reply-To: Every Day Digital <' . self::REPLY_TO . '>',
			)
		);
		remove_filter( 'wp_mail_from_name', $from );
		remove_action( 'phpmailer_init', $alt_body );
		return $ok;
	}

	/** Handles the form: checks, sends, logs, and returns to the page with the result. */
	public static function handle(): void {
		if ( ! current_user_can( self::CAP ) ) {
			wp_die( 'You are not allowed to do that.' );
		}
		check_admin_referer( self::ACTION );

		$email = sanitize_email( wp_unslash( $_POST['email'] ?? '' ) );
		$name  = sanitize_text_field( wp_unslash( $_POST['client_name'] ?? '' ) );
		$note  = sanitize_textarea_field( wp_unslash( $_POST['note'] ?? '' ) );
		$again = ! empty( $_POST['send_anyway'] );

		$back = admin_url( 'tools.php?page=' . self::PAGE );
		set_transient( self::LAST_EMAIL . get_current_user_id(), $email, 10 * MINUTE_IN_SECONDS );
		if ( ! is_email( $email ) ) {
			wp_safe_redirect( add_query_arg( 'edd_rr', 'invalid', $back ) );
			exit;
		}
		$last = self::last_sent( $email );
		if ( $last && ! $again && time() - $last < self::REPEAT_DAYS * DAY_IN_SECONDS ) {
			wp_safe_redirect( add_query_arg( 'edd_rr', 'recent', $back ) );
			exit;
		}

		$ok  = self::send( $email, $name, $note );
		$log = self::log();
		array_unshift(
			$log,
			array(
				'email' => $email,
				'name'  => $name,
				'time'  => time(),
				'ok'    => $ok,
			)
		);
		update_option( self::LOG, array_slice( $log, 0, self::LOG_SIZE ), false );

		wp_safe_redirect( add_query_arg( 'edd_rr', $ok ? 'sent' : 'failed', $back ) );
		exit;
	}

	/** Tools → Ask for a review. */
	public static function render(): void {
		if ( ! current_user_can( self::CAP ) ) {
			return;
		}
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- display only
		$status = sanitize_key( $_GET['edd_rr'] ?? '' );
		// phpcs:enable
		$email = (string) get_transient( self::LAST_EMAIL . get_current_user_id() );
		delete_transient( self::LAST_EMAIL . get_current_user_id() );
		// Gone after a reload, so the notices still read sensibly without it
		$who = '' !== $email ? $email : 'the client';

		$notices = array(
			'sent'    => array( 'success', 'Review request sent to ' . $who . '.' ),
			'failed'  => array( 'error', 'WordPress couldn’t send the email to ' . $who . '. Check that this site can send email (for example with an SMTP plugin), then try again.' ),
			'invalid' => array( 'error', 'That doesn’t look like an email address.' ),
			'recent'  => array( 'warning', ucfirst( $who ) . ' was asked in the last ' . self::REPEAT_DAYS . ' days. Tick “Send anyway” to ask again.' ),
		);

		echo '<div class="wrap"><h1>Ask for a review</h1>';
		if ( isset( $notices[ $status ] ) ) {
			printf( '<div class="notice notice-%s"><p>%s</p></div>', esc_attr( $notices[ $status ][0] ), esc_html( $notices[ $status ][1] ) );
		}
		echo '<p>Sends the client a short email asking for a Google review and to follow us on Facebook and LinkedIn. Replies go to ' . esc_html( self::REPLY_TO ) . '.</p>';

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		wp_nonce_field( self::ACTION );
		echo '<input type="hidden" name="action" value="' . esc_attr( self::ACTION ) . '">';
		echo '<table class="form-table" role="presentation">';
		echo '<tr><th scope="row"><label for="edd-rr-email">Client’s email</label></th><td><input type="email" id="edd-rr-email" name="email" class="regular-text" required value="' . esc_attr( 'recent' === $status ? $email : '' ) . '"></td></tr>';
		echo '<tr><th scope="row"><label for="edd-rr-name">First name</label></th><td><input type="text" id="edd-rr-name" name="client_name" class="regular-text"><p class="description">Optional. Without it the email starts “Hi there”.</p></td></tr>';
		echo '<tr><th scope="row"><label for="edd-rr-note">Personal note</label></th><td><textarea id="edd-rr-note" name="note" rows="3" class="large-text"></textarea><p class="description">Optional. Appears after the greeting, e.g. “Great working with you on the new store.”</p></td></tr>';
		if ( 'recent' === $status ) {
			echo '<tr><th scope="row">Asked recently</th><td><label><input type="checkbox" name="send_anyway" value="1"> Send anyway</label></td></tr>';
		}
		echo '</table>';
		submit_button( 'Send review request' );
		echo '</form>';

		echo '<h2>Preview</h2>';
		echo '<p class="description">Subject: ' . esc_html( self::SUBJECT ) . '</p>';
		echo '<iframe title="Email preview" style="width:100%;max-width:640px;height:560px;border:1px solid #dcdcde;background:#fff" srcdoc="' . esc_attr( self::html( 'Alex', '' ) ) . '"></iframe>';

		$log = self::log();
		if ( $log ) {
			echo '<h2>Sent</h2><table class="widefat striped" style="max-width:640px"><thead><tr><th>Email</th><th>Name</th><th>Date</th><th>Result</th></tr></thead><tbody>';
			foreach ( $log as $entry ) {
				printf(
					'<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>',
					esc_html( $entry['email'] ),
					esc_html( $entry['name'] ),
					esc_html( wp_date( 'j M Y, g:ia', (int) $entry['time'] ) ),
					! empty( $entry['ok'] ) ? 'Sent' : 'Failed'
				);
			}
			echo '</tbody></table>';
		}
		echo '</div>';
	}
}

EDD_Review_Request::init();
