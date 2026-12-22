-- Plays logged before the "Je luistert naar Radio Atlantis - " prefix was stripped
-- were split as artist = the slogan, title = "Artist - Title". Re-split them.
UPDATE `plays` SET
	`text` = `title`,
	`artist` = CASE WHEN instr(`title`, ' - ') > 0 THEN trim(substr(`title`, 1, instr(`title`, ' - ') - 1)) ELSE '' END,
	`title` = CASE WHEN instr(`title`, ' - ') > 0 THEN trim(substr(`title`, instr(`title`, ' - ') + 3)) ELSE `title` END
WHERE lower(`artist`) LIKE 'je luistert naar%';
