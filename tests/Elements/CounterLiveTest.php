<?php
/**
 * Counter: thousands separator, live tick rate and the 1e12 limit.
 *
 * @package WeeBuilder
 */

declare(strict_types=1);

namespace WeeBuilder\Tests\Elements;

use WeeBuilder\Elements\Core\Counter;
use PHPUnit\Framework\TestCase;

final class CounterLiveTest extends TestCase {

	private function render( array $content ): string {
		$counter = new Counter();
		return $counter->render( array( 'type' => 'counter', 'id' => 'n_1', 'content' => $content ), '' );
	}

	public function test_live_rate_and_separator_are_printed_only_when_set(): void {
		$plain = $this->render( array( 'end' => 1200 ) );
		$this->assertStringNotContainsString( 'data-wee-counter-rate', $plain );
		$this->assertStringNotContainsString( 'data-wee-counter-sep', $plain );

		$live = $this->render( array( 'start' => 35018537135, 'end' => 35018537135, 'liveRate' => 187, 'separator' => true, 'title' => '' ) );
		$this->assertStringContainsString( 'data-wee-counter-rate="187"', $live );
		$this->assertStringContainsString( 'data-wee-counter-sep="1"', $live );
		$this->assertStringContainsString( '>35,018,537,135</span>', $live );
		$this->assertStringNotContainsString( 'wee-counter__title', $live );
	}

	public function test_rate_is_clamped(): void {
		$this->assertStringContainsString( 'data-wee-counter-rate="100000"', $this->render( array( 'end' => 5, 'liveRate' => 99999999 ) ) );
		$this->assertStringNotContainsString( 'data-wee-counter-rate', $this->render( array( 'end' => 5, 'liveRate' => -3 ) ) );
	}

	public function test_numbers_above_a_billion_are_kept(): void {
		$this->assertStringContainsString( 'data-wee-counter-end="35018537135"', $this->render( array( 'end' => 35018537135 ) ) );
	}
}
