extends SceneTree
const InputDriver=preload("pilot.gd")

func _initialize() -> void:
	var errors:=0
	for difficulty in 3:
		var driver:=InputDriver.new(difficulty)
		var ok:=driver.campaign()
		var book:=driver.book
		print("STORY ",difficulty," completed=",ok," time=",book.clock()," enemies=",book.victories," hp=",roundi(driver.a.hp)," hits=",driver.hits," deflect=",book.deflects," wounds=",driver.damage," ring=",driver.game.race.ring," race=",snappedf(book.record,.1))
		errors+=driver.errors
	quit(mini(errors,1))
