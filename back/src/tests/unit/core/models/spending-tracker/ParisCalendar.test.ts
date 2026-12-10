import expect from "../../../../test-helpers.js";
import ParisCalendar from "../../../../../core/models/spending-tracker/ParisCalendar.js";

describe("Unit | Core | Models | ParisCalendar", function () {
  describe("#atTimeOfDayOf", function () {
    it("should move the reference to the given day at the same Paris time", function () {
      // given 10:30 à Paris (heure d'hiver)
      const reference = new Date("2026-12-06T09:30:00.000Z");

      // when
      const instant = ParisCalendar.atTimeOfDayOf("2026-12-01", reference);

      // then
      expect(instant).to.deep.equal(new Date("2026-12-01T09:30:00.000Z"));
    });

    it("should keep the Paris time across a daylight saving change", function () {
      // given 10:30 à Paris (heure d'hiver)
      const reference = new Date("2026-12-06T09:30:00.000Z");

      // when (heure d'été)
      const instant = ParisCalendar.atTimeOfDayOf("2026-07-14", reference);

      // then
      expect(instant).to.deep.equal(new Date("2026-07-14T08:30:00.000Z"));
    });

    it("should stay within the given day when it is shorter than the reference day", function () {
      // given 23:30 à Paris le jour du passage à l'heure d'hiver (journée de 25 h)
      const reference = new Date("2026-10-25T22:30:00.000Z");

      // when
      const instant = ParisCalendar.atTimeOfDayOf("2026-10-20", reference);

      // then
      expect(ParisCalendar.parisDayOf(instant)).to.equal("2026-10-20");
    });
  });

  describe("#countBuckets", function () {
    it("range-01 should count one bucket per day, both ends included", function () {
      expect(ParisCalendar.countBuckets("2026-12-01", "2026-12-31", "day")).to.equal(31);
      expect(ParisCalendar.countBuckets("2026-12-01", "2026-12-01", "day")).to.equal(1);
    });

    it("range-01 should count the weeks touched by the range", function () {
      // du mercredi 2 décembre au lundi 7 décembre 2026 : deux semaines
      expect(ParisCalendar.countBuckets("2026-12-02", "2026-12-07", "week")).to.equal(2);
      expect(ParisCalendar.countBuckets("2026-12-07", "2026-12-13", "week")).to.equal(1);
    });

    it("range-01 should count the months touched by the range", function () {
      expect(ParisCalendar.countBuckets("2026-11-30", "2027-01-01", "month")).to.equal(3);
      expect(ParisCalendar.countBuckets("2026-12-01", "2026-12-31", "month")).to.equal(1);
    });

    it("range-01 should count a huge range without building it", function () {
      expect(ParisCalendar.countBuckets("0001-01-01", "9999-12-31", "day")).to.equal(3652059);
    });
  });
});
