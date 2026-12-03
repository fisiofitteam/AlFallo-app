import XCTest
import UIKit
final class NativeReview: XCTestCase {
 override func tearDown() { UIPasteboard.general.items=[]; super.tearDown() }
 let app = XCUIApplication(bundleIdentifier: "com.alfallonutrition.app")
 func shot(_ name: String) {
  sleep(2)
  XCTAssertEqual(app.state, .runningForeground)
  let attachment = XCTAttachment(screenshot: app.screenshot())
  attachment.name = name
  attachment.lifetime = .keepAlways
  add(attachment)
 }
 func link(_ name: String) {
  let matches=app.links.matching(identifier:name).allElementsBoundByIndex
  guard let link=matches.last else { XCTFail("Missing link: " + name); return }
  XCTAssertTrue(link.waitForExistence(timeout:20))
  link.tap()
  sleep(2)
 }
 func testNativeScreenshots() throws {
  continueAfterFailure = false
  let url=try XCTUnwrap(Bundle(for:Self.self).url(forResource:"demo",withExtension:"json"))
  let credentials=try JSONSerialization.jsonObject(with:Data(contentsOf:url)) as! [String:Any]
  UIPasteboard.general.string=credentials["password"] as? String
  app.launch()
  XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout:30))
  let logout=app.buttons["Cerrar sesión"]
  if logout.waitForExistence(timeout:5) { logout.tap() }
  let email=app.textFields["Email"]
  XCTAssertTrue(email.waitForExistence(timeout:30))
  email.tap()
  email.typeText(credentials["email"] as! String)
  let password=app.secureTextFields["Contraseña"]
  password.tap()
  password.press(forDuration:1.2)
  let paste=app.menuItems["Pegar"]
  if paste.waitForExistence(timeout:3) { paste.tap() }
  else {
   let alternate=app.buttons["Pegar"]
   XCTAssertTrue(alternate.waitForExistence(timeout:3),"Paste control unavailable")
   alternate.tap()
  }
  let allow=app.buttons["Permitir pegar"]
  if allow.waitForExistence(timeout:2) { allow.tap() }
  app.buttons["Entrar"].tap()
  XCTAssertTrue(app.buttons["Cerrar sesión"].waitForExistence(timeout:30))
  XCTAssertTrue(app.staticTexts["Atleta"].exists)
  UIPasteboard.general.items=[]
  shot("01-Inicio")
  link("Mi plan")
  XCTAssertTrue(app.staticTexts["Plan de rendimiento · Semana tipo"].waitForExistence(timeout:20))
  shot("02-Mi-plan")
  let plan=app.links.containing(NSPredicate(format:"label CONTAINS %@", "Plan de rendimiento")).firstMatch
  if plan.exists { plan.tap() } else { app.staticTexts["Plan de rendimiento · Semana tipo"].tap() }
  XCTAssertTrue(app.links["Plan completo"].waitForExistence(timeout:20))
  shot("03-Plan-detalle")
  link("Progreso")
  XCTAssertTrue(app.staticTexts["Mi progreso"].waitForExistence(timeout:20))
  shot("04-Progreso")
  link("Comunidad")
  XCTAssertTrue(app.staticTexts["¡Bienvenido a Al Fallo!"].waitForExistence(timeout:20))
  shot("05-Comunidad")
  link("Inicio")
  link("Recetas")
  shot("06-Recetas")
  print("NATIVE_DEMO_SIX_SCREENS_CAPTURED")
 }
}
