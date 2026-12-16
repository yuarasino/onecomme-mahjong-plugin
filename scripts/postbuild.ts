import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import Mustache from "mustache"
import * as meta from "../src/meta.ts"

const templateUrl = new URL("./README.temp", import.meta.url)
const distUrl = new URL("../dist/", import.meta.url)
const readmeUrl = new URL("README.txt", distUrl)

function postbuild() {
  const template = readFileSync(templateUrl, "utf8")
  const readme = Mustache.render(template, meta)
  mkdirSync(distUrl, { recursive: true })
  writeFileSync(readmeUrl, readme, "utf8")
}

postbuild()
